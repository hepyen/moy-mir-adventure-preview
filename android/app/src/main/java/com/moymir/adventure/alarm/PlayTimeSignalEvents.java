package com.moymir.adventure.alarm;
import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

final class PlayTimeSignalEvents {
    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences("miro_playtime_confirmations_v2", Context.MODE_PRIVATE);
    }
    private static boolean valid(String session) {
        return session != null && session.matches("[a-fA-F0-9-]{36}");
    }
    static synchronized boolean isOpen(Context c,String session) {
        return valid(session) && store(c).contains(session + ":shown") && !store(c).contains(session + ":confirmed");
    }
    static synchronized boolean isConfirmed(Context c,String session) {
        return valid(session) && store(c).contains(session+":confirmed");
    }
    static synchronized void shown(Context c,String session) {
        if (!valid(session)) return;
        SharedPreferences p=store(c);
        if (!p.contains(session+":shown")) p.edit().putLong(session+":shown",System.currentTimeMillis()).commit();
    }
    static synchronized void confirm(Context c,String session) {
        if (!valid(session)) return;
        shown(c,session);
        SharedPreferences p=store(c);
        if (!p.contains(session+":confirmed")) p.edit().putLong(session+":confirmed",System.currentTimeMillis()).commit();
    }
    static synchronized JSONArray events(Context c){
        SharedPreferences p=store(c);
        JSONArray out=new JSONArray();
        for(String key:p.getAll().keySet()){
            if(!key.endsWith(":shown"))continue;
            String id=key.substring(0,key.length()-6);
            try {
                JSONObject o=new JSONObject();
                o.put("session",id);o.put("shownAt",p.getLong(key,0));
                o.put("confirmedAt",p.getLong(id+":confirmed",0));
                out.put(o);
            } catch(org.json.JSONException ignored){}
        }
        return out;
    }
    static synchronized void forget(Context c,String session){
        if(valid(session))store(c).edit().remove(session+":shown").remove(session+":confirmed").commit();
    }
}
