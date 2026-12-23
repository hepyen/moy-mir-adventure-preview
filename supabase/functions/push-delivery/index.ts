type ServiceAccount={project_id:string;client_email:string;private_key:string};
const API_SCOPE="https://www.googleapis.com/auth/firebase.messaging";
function b64url(bytes:Uint8Array){let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"")}
const encoder=new TextEncoder();
async function firebaseToken(sa:ServiceAccount){
 const now=Math.floor(Date.now()/1000);
 const header=b64url(encoder.encode(JSON.stringify({alg:"RS256",typ:"JWT"})));
 const payload=b64url(encoder.encode(JSON.stringify({iss:sa.client_email,scope:API_SCOPE,aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3400})));
 const keyData=Uint8Array.from(atob(sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"")),x=>x.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",keyData,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const signature=new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,encoder.encode(header+"."+payload)));
 const assertion=header+"."+payload+"."+b64url(signature);
 const resp=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
 if(!resp.ok)throw new Error("Firebase OAuth unavailable "+resp.status);
 const json=await resp.json();
 if(typeof json.access_token!=="string")throw new Error("Missing OAuth token");
 return json.access_token as string;
}
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Not found",{status:404});
 const adminSecret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 const url=Deno.env.get("SUPABASE_URL");
 if(!adminSecret||!url)return new Response("Server unavailable",{status:503});
 // This function requires service-role Bearer authorization from a trusted scheduler.
 const {createClient}=await import("npm:@supabase/supabase-js@2");
 const db=createClient(url,adminSecret,{auth:{persistSession:false,autoRefreshToken:false}});
 const workerKey=req.headers.get("x-worker-key")??"";
 if(workerKey.length<40)return new Response("Forbidden",{status:403});
 const {data:allowed,error:authError}=await db.rpc("verify_push_worker_token",{provided:workerKey});
 if(authError||allowed!==true)return new Response("Forbidden",{status:403});
 let serviceRaw=Deno.env.get("FCM_SERVICE_ACCOUNT_JSON");
 if(!serviceRaw){
   const {data:file,error:fileError}=await db.storage.from("moymir-server-private").download("fcm/service-account.json");
   if(fileError||!file)return Response.json({ready:false,reason:"Firebase credentials missing from secure storage"},{status:503});
   serviceRaw=await file.text();
 }
 const service=JSON.parse(serviceRaw) as ServiceAccount;
 if(!service.project_id||!service.private_key||!service.client_email)return new Response("Incomplete Firebase credentials",{status:503});
 const access=await firebaseToken(service);
 const {data:jobs,error}=await db.from("push_delivery_queue").select("notification_id,recipient_id,attempts").is("processed_at",null).lte("next_attempt_at",new Date().toISOString()).order("created_at",{ascending:true}).limit(20);
 if(error)return new Response("Unable to read queue",{status:500});
 let sent=0,failed=0;
 for(const job of jobs??[]){
  const {data:notif}=await db.from("family_notifications").select("title,body,kind,source_id").eq("id",job.notification_id).maybeSingle();
  const {data:tokens}=await db.from("device_push_tokens").select("token").eq("user_id",job.recipient_id);
  if(!notif){await db.from("push_delivery_queue").update({processed_at:new Date().toISOString(),error_note:"Notification expired"}).eq("notification_id",job.notification_id);continue}
  let alarmData:Record<string,string>|null=null;
  if(notif.kind==="playtime_started"&&notif.source_id){
   const {data:s}=await db.from("moymir_playtime_sessions").select("id,child_id,family_id,status,reviewed_by,started_at,minutes,direct_start,parent_done_at").eq("id",notif.source_id).maybeSingle();
   if(s&&s.child_id===job.recipient_id&&s.status==="active"&&s.direct_start&&s.reviewed_by&&!s.parent_done_at&&s.started_at){
    const end=Date.parse(s.started_at)+s.minutes*60000;
    if(end>Date.now()){
     const {data:p}=await db.from("family_child_profiles").select("display_name").eq("family_id",s.family_id).eq("child_id",s.child_id).maybeSingle();
     alarmData={kind:"playtime_arm",source_id:s.id,child_id:s.child_id,end_at:String(end),child_name:String(p?.display_name??"Илья").slice(0,80)};
    }
   }
  }
  let success=0;let failure="";
  for(const t of tokens??[]){
   const push=alarmData?{message:{token:t.token,data:alarmData,android:{priority:"high",ttl:Math.max(1,Math.floor((Number(alarmData.end_at)-Date.now())/1000))+"s",restricted_package_name:"com.moymir.adventure"}}}:{message:{token:t.token,notification:{title:notif.title,body:notif.body},data:{kind:notif.kind,source_id:notif.source_id??""},android:{priority:"high"}}};
   const res=await fetch("https://fcm.googleapis.com/v1/projects/"+encodeURIComponent(service.project_id)+"/messages:send",{method:"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},body:JSON.stringify(push)});
   if(res.ok)success++;else failure="FCM "+res.status;
  }
  if(success>0){sent++;await db.from("push_delivery_queue").update({processed_at:new Date().toISOString(),attempts:job.attempts+1,error_note:null}).eq("notification_id",job.notification_id)}
  else {failed++;let attempt=Math.min(job.attempts+1,25);await db.from("push_delivery_queue").update({attempts:attempt,next_attempt_at:new Date(Date.now()+Math.min(120,Math.pow(2,Math.min(attempt,7)))*60000).toISOString(),error_note:failure||"Recipient device not registered"}).eq("notification_id",job.notification_id)}
 }
 return Response.json({ready:true,processed:(jobs??[]).length,sent,failed});
});
