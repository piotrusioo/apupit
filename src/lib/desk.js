// Kopia notatek w Wordzie w folderze na pulpicie
import { get, toast, useStore } from '../store.js'
import { exportDocx } from './docx-export.js'
import { isEmpty } from './names.js'
import { useEffect, useState } from 'react'
let saved = null, timer, busy = null, told = false
const subs = new Set(), tell = () => subs.forEach(f => f({}))
const sig = n => [n.rev || 1, n.title, n.subject].join('|')
export const deskFile = id => saved?.[id]?.file
export function useDesk() { const [, f] = useState(); useEffect(() => { subs.add(f); return () => subs.delete(f) }, []); useStore(); return saved }
async function run() {
  if (window.api.phone || !get().db.settings.desk) return
  saved ||= await window.api.deskStatus()
  for (const n of get().notes) {
    if (isEmpty(n.doc) || saved[n.id]?.sig === sig(n)) continue
    try {
      const s = sig(n), data = await (await exportDocx(n.title, n.doc)).arrayBuffer()
      const r = await window.api.deskSave({ id: n.id, title: n.title, subject: n.subject, sig: s, data })
      if (r.error) { if (!told) { told = true; toast(r.error) } } else { saved[n.id] = r; told = false; tell() }
    } catch (e) { if (!told) { told = true; toast('Nie udało się zapisać notatki na pulpicie: ' + e.message) } }
  }
}
export async function syncDesk() { clearTimeout(timer); while (busy) await busy; busy = run().finally(() => { busy = null }); return busy }
export const deskLater = (ms = 15000) => { clearTimeout(timer); timer = setTimeout(syncDesk, ms) }
export async function deskRemove(id) { if (busy) await busy; await window.api.deskRemove(id); if (saved) delete saved[id]; tell() }
