import React from 'react'
import {createRoot} from 'react-dom/client'
import {SevenIslands,make,update,completeProgress} from '../../../src/legacyWorld/runner/SevenIslands'
Object.assign(window,{islandMake:make,islandUpdate:update,islandComplete:completeProgress})
createRoot(document.getElementById('root')!).render(<SevenIslands userId="qa-island" preview={false} soundEnabled={false} onClose={()=>document.body.dataset.closed='yes'}/>)
