import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Zaslony } from '../ui-zaslony.jsx'
import Korekta from '../ui-korekta.jsx'
import { Autokorekta } from '../editor/autokorekta.js'
import { pola } from '../lib/zaslony.js'
import { useEditor, EditorContent, useEditorState } from '@tiptap/react'
import * as I from 'lucide-react'
import { TaskItem } from '@tiptap/extension-list'
import { extensions, setCan, ZAK, RAMKI } from '../editor/extensions.jsx'
import { editNote, ensureQuestions, get, go, toast, removeNote, renameNote, setSettings, snapshot, SUBJECTS, useStore } from '../store.js'
import { Dialog, Know, RenameNote, Tag } from '../ui.jsx'
import { levelName, noteLevel, dueCount } from '../lib/learn.js'
import { useDesk } from '../lib/desk.js'
import { Hasla, Hide, prawa, Refs, refreshRefs, setHasla, setHide, spots } from '../editor/live.js'
import { lawOfSubject } from '../lib/laws.js'
import { KOLOR, sections } from '../lib/plan.js'
import { fold } from '../lib/quiz.js'
import { pack } from '../lib/share.js'
import { exportDocx } from '../lib/docx-export.js'
import { toNB } from '../lib/nb.js'

const FONTS = [['', 'Literata'], ['Sofia Sans', 'Sofia Sans'], ['Arial', 'Arial'], ['Times New Roman', 'Times New Roman'], ['Calibri', 'Calibri']]
const COLORS = ['#17233f', '#c8202f', '#1b4fae', '#007f68', '#a85400', '#6a4ce2']
export const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f) })

// Zasłaniamy zaznaczony obrazek, a gdy w notatce jest tylko jeden, to właśnie ten
function cover(ed) {
  const all = []; ed.state.doc.descendants((n, pos) => { if (n.type.name === 'image') all.push({ n, pos }) })
  const x = ed.state.selection.node?.type.name === 'image' ? all.find(y => y.pos === ed.state.selection.from) : all.length === 1 && all[0]
  if (!x) return toast(all.length ? 'Kliknij najpierw obrazek, który chcesz zasłonić.' : 'Najpierw wstaw obrazek, na przykład zdjęcie schematu z tablicy.')
  return { pos: x.pos, src: x.n.attrs.src, pola: pola(x.n.toJSON()) }
}
function Bar({ ed, note }) {
  const [kor, setKor] = useState(false), [zas, setZas] = useState(null), saveZas = l => { ed.view.dispatch(ed.state.tr.setNodeAttribute(zas.pos, 'zaslony', l.length ? l : null)); setZas(null); toast(l.length ? `Zasłony zapisane. Pytania z tego obrazka w quizie: ${l.length}` : 'Zasłony usunięte') }
  const s = useEditorState({ editor: ed, selector: ({ editor: e }) => ({
    b: e.isActive('bold'), i: e.isActive('italic'), u: e.isActive('underline'), s: e.isActive('strike'), ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), tl: e.isActive('taskList'), tb: e.isActive('table'), h: [1, 2, 3].find(l => e.isActive('heading', { level: l })) || 0,
    z: e.isActive('zak') ? e.getAttributes('zak').kind : '', al: ['center', 'right', 'justify'].find(a => e.isActive({ textAlign: a })) || 'left', undo: e.can().undo(), redo: e.can().redo(), font: e.getAttributes('textStyle').fontFamily || '', size: e.getAttributes('textStyle').fontSize || '', color: e.getAttributes('textStyle').color || COLORS[0] }) })
  const c = () => ed.chain().focus()
  const B = ({ icon: Ic, label, on, ...p }) => <button className={on ? 'on' : ''} aria-pressed={on} title={label} aria-label={label} onMouseDown={e => e.preventDefault()} {...p}><Ic size={18} /></button>
  const pic = async () => { for (const f of await window.api.pick({ name: 'Obrazy', ext: ['png', 'jpg', 'jpeg', 'gif', 'webp'], multi: true })) c().setImage({ src: await readFile(new Blob([f.data], { type: 'image/' + f.name.split('.').pop().toLowerCase().replace('jpg', 'jpeg') })) }).run() }
  const ins = (type, attrs, content) => c().insertContent({ type, attrs, content }).run()
  return <div className="toolbar" role="toolbar" aria-label="Formatowanie">
    <div className="tg"><B icon={I.Undo2} label="Cofnij (Ctrl+Z)" disabled={!s.undo} onClick={() => c().undo().run()} /><B icon={I.Redo2} label="Ponów (Ctrl+Y)" disabled={!s.redo} onClick={() => c().redo().run()} /><B icon={I.SpellCheck} label="Popraw przecinki i pisownię w całej notatce" onClick={() => setKor(true)} />{kor && <Korekta ed={ed} onApply={() => editNote(note.id, snapshot(get().notes.find(n => n.id === note.id), 'Przed poprawą pisowni'))} onClose={() => setKor(false)} />}</div>
    <div className="tg">
      <select aria-label="Styl" value={s.h} onChange={e => (+e.target.value ? c().setHeading({ level: +e.target.value }).run() : c().setParagraph().run())}><option value="0">Tekst</option><option value="1">Tytuł</option><option value="2">Dział</option><option value="3">Podpunkt</option></select>
      <select aria-label="Krój pisma" value={s.font} onChange={e => (e.target.value ? c().setFontFamily(e.target.value).run() : c().unsetFontFamily().run())}>{FONTS.map(f => <option key={f[0]} value={f[0]}>{f[1]}</option>)}</select>
      <select aria-label="Rozmiar" value={s.size} onChange={e => (e.target.value ? c().setFontSize(e.target.value).run() : c().unsetFontSize().run())}><option value="">Rozmiar</option>{[12, 14, 16, 18, 20, 24, 30, 36].map(x => <option key={x} value={x + 'px'}>{x}</option>)}</select>
    </div>
    <div className="tg"><B icon={I.Bold} label="Pogrubienie (Ctrl+B)" on={s.b} onClick={() => c().toggleBold().run()} /><B icon={I.Italic} label="Kursywa (Ctrl+I)" on={s.i} onClick={() => c().toggleItalic().run()} /><B icon={I.Underline} label="Podkreślenie (Ctrl+U)" on={s.u} onClick={() => c().toggleUnderline().run()} /><B icon={I.Strikethrough} label="Przekreślenie" on={s.s} onClick={() => c().toggleStrike().run()} />
      <span className="inks">{COLORS.map(x => <button key={x} title="Kolor tekstu" aria-label={`Kolor tekstu ${x}`} className={s.color === x ? 'on' : ''} style={{ background: x }} onMouseDown={e => e.preventDefault()} onClick={() => (x === COLORS[0] ? c().unsetColor().run() : c().setColor(x).run())} />)}</span></div>
    <div className="tg markers">{Object.entries(ZAK).map(([k, l], i) => <button key={k} className={`mk k-${k} ${s.z === k ? 'on' : ''}`} aria-pressed={s.z === k} title={`${l} (Alt+${i + 1})`} onMouseDown={e => e.preventDefault()} onClick={() => c().zakresl(k).run()}>{l}</button>)}</div>
    <div className="tg"><B icon={I.List} label="Punktory" on={s.ul} onClick={() => c().toggleBulletList().run()} /><B icon={I.ListOrdered} label="Numerowanie" on={s.ol} onClick={() => c().toggleOrderedList().run()} /><B icon={I.ListChecks} label="Lista kontrolna" on={s.tl} onClick={() => c().toggleTaskList().run()} />
      {[['left', I.TextAlignStart, 'Do lewej'], ['center', I.TextAlignCenter, 'Wyśrodkuj'], ['right', I.TextAlignEnd, 'Do prawej'], ['justify', I.TextAlignJustify, 'Wyjustuj']].map(([a, Ic, l]) => <B key={a} icon={Ic} label={l} on={s.al === a} onClick={() => c().setTextAlign(a).run()} />)}</div>
    <div className="tg"><B icon={I.Table2} label="Wstaw tabelę" onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} /><B icon={I.ImagePlus} label="Wstaw obraz" onClick={pic} /><B icon={I.ScanEye} label="Zasłoń fragmenty obrazka do quizu" onClick={() => setZas(cover(ed) || null)} />{zas && <Zaslony src={zas.src} pola={zas.pola} onSave={saveZas} onClose={() => setZas(null)} />}<B icon={I.ChartColumn} label="Wstaw wykres" onClick={() => ins('wykres', { kind: 'slupki', title: '', unit: '', rows: [['', ''], ['', ''], ['', '']] })} /><B icon={I.Network} label="Wstaw mapę myśli" onClick={() => ins('mapa', { kind: 'mapa', title: '', text: 'Temat\n  Pierwsza gałąź\n    Szczegół\n  Druga gałąź' })} /><B icon={I.ArrowDownNarrowWide} label="Wstaw schemat krok po kroku" onClick={() => ins('mapa', { kind: 'schemat', title: '', text: 'Pierwszy krok\nDrugi krok\nTrzeci krok' })} /><B icon={I.Milestone} label="Wstaw oś czasu" onClick={() => ins('mapa', { kind: 'os', title: '', text: '1997 | Uchwalenie Konstytucji RP' })} /><B icon={I.Split} label="Wstaw drzewko decyzji" onClick={() => ins('mapa', { kind: 'drzewko', title: '', text: 'Czy pierwsza przesłanka jest spełniona?\n  nie: Rozwiązanie\n  tak: Czy druga przesłanka jest spełniona?\n    nie: Rozwiązanie\n    tak: Rozwiązanie' })} />
      <select aria-label="Wstaw ramkę" value="" onChange={e => ins('ramka', { kind: e.target.value, title: e.target.value === 'def' || e.target.value === 'art' ? '' : RAMKI[e.target.value][0] }, [{ type: 'paragraph' }])}><option value="" disabled>Ramka</option>{Object.entries(RAMKI).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></div>
    {s.tb && <div className="tg table-tools"><button onClick={() => c().addRowAfter().run()}>+ wiersz</button><button onClick={() => c().addColumnAfter().run()}>+ kolumna</button><button onClick={() => c().deleteRow().run()}>Usuń wiersz</button><button onClick={() => c().deleteColumn().run()}>Usuń kolumnę</button><button onClick={() => c().mergeOrSplit().run()}>Scal lub podziel</button><button onClick={() => c().deleteTable().run()}>Usuń tabelę</button></div>}
  </div>
}

function HideBar({ ed, side, setSide, kinds, setKinds, shown, setShown, onEnd }) {
  const list = side ? prawa(ed.state.doc) : spots(ed.state.doc, kinds), rest = list.filter(x => !shown.has(x.id)), next = () => { const x = rest.find(y => document.querySelector(`[data-zas="${y.id}"]`)?.getBoundingClientRect().top > 110) || rest[0]; if (!x) return; setShown(new Set([...shown, x.id])); const el = document.querySelector(`[data-zas="${x.id}"]`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }
  useEffect(() => { setHasla(ed, side); setHide(ed, { list, shown }) }, [side, kinds, shown])
  useEffect(() => { const f = e => { if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)) return; if (e.key === ' ') { e.preventDefault(); next() } if (e.key === 'Escape') onEnd() }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) })
  return <div className="toolbar hidebar" role="toolbar" aria-label="Zasłanianie"><b><I.EyeOff size={18} /> Odkryte {list.length - rest.length} z {list.length}</b>{side && <span className="hint pc">Spacja odkrywa kolejną</span>}<span className="seg"><button aria-selected={side} onClick={() => setSide(true)}>Prawa strona</button><button aria-selected={!side} onClick={() => setSide(false)}>Zakreślenia</button></span>{!side && <span className="tg markers">{Object.entries(ZAK).map(([k, l]) => <button key={k} className={`mk k-${k} ${kinds.includes(k) ? '' : 'out'}`} aria-pressed={kinds.includes(k)} title={kinds.includes(k) ? `Nie zasłaniaj: ${l}` : `Zasłaniaj: ${l}`} onClick={() => setKinds(kinds.includes(k) ? kinds.filter(x => x !== k) : [...kinds, k])}>{l}</button>)}</span>}<span className="sp" /><button onClick={() => setShown(new Set(list.map(x => x.id)))}>Odkryj wszystko</button><button onClick={() => setShown(new Set())}>Zasłoń od nowa</button><button className="end" onClick={onEnd}>Zakończ</button></div>
}

export default function Editor({ note }) {
  const [hide, setHid] = useState(false), [side, setSid] = useState(true), [edit, setEd] = useState(() => !/"text":"\s*\S/.test(JSON.stringify(note.doc)) && !/"(wykres|mapa|image)"/.test(JSON.stringify(note.doc))), panel = !!useStore().db.settings.panel, [kinds, setKinds] = useState(Object.keys(ZAK)), [shown, setShown] = useState(new Set())
  const page = useRef(), [vers, setVers] = useState(false), [heads, setHeads] = useState([]), [words, setWords] = useState(0), [ren, setRen] = useState(false), file = useDesk()?.[note.id]?.file
  const outline = ed => { const h = []; ed.state.doc.descendants((n, pos) => { if (n.type.name === 'heading') h.push({ t: n.textContent, l: n.attrs.level, pos }); return n.type.name === 'doc' }); setHeads(h); setWords((ed.state.doc.textBetween(0, ed.state.doc.content.size, ' ', ' ').match(/[\p{L}\d]+/gu) || []).length) }
  const images = (view, files, pos) => { const im = [...(files || [])].filter(f => f.type.startsWith('image/')); if (!im.length) return false; im.forEach(async f => { const n = view.state.schema.nodes.image.create({ src: await readFile(f) }); view.dispatch(pos != null ? view.state.tr.insert(pos, n) : view.state.tr.replaceSelectionWith(n)) }); return true }
  const law = () => lawOfSubject(get().notes.find(n => n.id === note.id)?.subject || ''), live = useRef(), own = useRef(null)
  // odhaczanie działa też przy czytaniu
  const tick = (node, checked) => { const v = live.current?.view; let at = -1; v?.state.doc.descendants((n, pos) => { if (n === node) at = pos; return at < 0 }); if (at < 0) return false; v.dispatch(v.state.tr.setNodeMarkup(at, undefined, { ...node.attrs, checked })); return true }
  const ed = useEditor({ extensions: [...extensions.filter(x => x.name !== 'taskItem'), TaskItem.configure({ nested: true, onReadOnlyChecked: tick }), Autokorekta.configure({ on: () => get().db.settings.korekta !== false }), Refs.configure({ law }), Hasla.configure({ law }), Hide.configure({ onTap: id => setShown(s => { const x = new Set(s); x.has(id) ? x.delete(id) : x.add(id); return x }) })], content: note.doc, shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'paper', spellcheck: 'true', lang: 'pl' }, handlePaste: (v, e) => !e.clipboardData.getData('text/html') && images(v, e.clipboardData.files), handleDrop: (v, e) => images(v, e.dataTransfer?.files, v.posAtCoords({ left: e.clientX, top: e.clientY })?.pos) },
    onCreate: ({ editor }) => outline(editor), onUpdate: ({ editor }) => { editNote(note.id, { doc: (own.current = editor.getJSON()) }); outline(editor) } }, [note.id])
  // treść zmieniona na drugim urządzeniu pojawia się od razu, a kursor zostaje na miejscu
  useEffect(() => { if (!ed || own.current === note.doc) return; if (own.current && own.id === note.id && JSON.stringify(ed.getJSON()) !== JSON.stringify(note.doc)) { const p = ed.state.selection.from; ed.commands.setContent(note.doc, { emitUpdate: false }); ed.commands.setTextSelection(Math.min(p, ed.state.doc.content.size)); outline(ed) } own.current = note.doc; own.id = note.id }, [ed, note.doc, note.id])
  live.current = ed
  // z wyszukiwarki od razu do znalezionego akapitu
  useEffect(() => { const b = get().view.blok; if (!ed || b == null) return; const t = setTimeout(() => { const el = ed.view.dom.children[b]; el?.scrollIntoView({ block: 'center' }); el?.animate([{ background: '#ffe45c' }, { background: '#ffe45c00' }], 2200) }, 120); return () => clearTimeout(t) }, [ed])
  useEffect(() => { ed && refreshRefs(ed) }, [ed, note.subject])
  useEffect(() => { if (!ed) return; setCan(ed, edit && !hide); if (!hide) setHasla(ed, !edit) }, [ed, edit, hide])
  // po zmianie trybu zostań w tym samym miejscu notatki
  const mode = on => { const box = page.current, top = box.getBoundingClientRect().top, el = [...ed.view.dom.children].find(x => x.getBoundingClientRect().bottom > top + 8), i = [...ed.view.dom.children].indexOf(el), y = el?.getBoundingClientRect().top; setEd(on); setTimeout(() => { const e = ed.view.dom.children[i]; if (e) box.scrollTop += e.getBoundingClientRect().top - y; if (on) ed.view.dom.focus({ preventScroll: true }) }, 60) }
  const hiding = on => { const right = on && prawa(ed.state.doc).length > 0; if (on && !right && !spots(ed.state.doc, Object.keys(ZAK)).length) return toast('Nie ma czego zasłonić. Zakreśl pojęcia albo pozwól, żeby program zrobił to za Ciebie.', { label: 'Popraw notatkę', run: () => go('popraw', { id: note.id }) }); setShown(new Set()); if (on) { setSid(right); setEd(false) } else setHide(ed, null); setHid(on) }
  const share = async () => { try { ensureQuestions(note.id); const n = cur(), p = await window.api.saveAs({ name: n.title, ext: 'apupit', data: pack(n) }); if (p) toast(`Paczka gotowa: ${p}. Wyślij ją komuś, kto ma apupit.`) } catch (e) { toast('Nie udało się zapisać paczki: ' + e.message) } }
  const map = useMemo(() => sections(note), [note.questions]), byHead = t => map.find(s => fold(s.sec) === fold(t.replace(/^\d+[.)]\s*/, '')))
  const jump = pos => { const e = ed.view.nodeDOM(pos); e?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const cur = () => get().notes.find(n => n.id === note.id)
  const save = async kind => {
    try {
      const n = cur(), data = kind === 'pdf' ? 'pdf' : kind === 'docx' ? await (await exportDocx(n.title, n.doc)).arrayBuffer() : toNB(n.doc).text
      const p = await window.api.saveAs({ name: n.title, ext: kind, data }); if (p) toast('Zapisano: ' + p)
    } catch (e) { toast('Nie udało się zapisać pliku: ' + e.message) }
  }
  const restore = v => { const n = cur(); editNote(note.id, { ...snapshot(n, 'Przed przywróceniem'), doc: v.doc }); ed.commands.setContent(v.doc, { emitUpdate: false }); outline(ed); setVers(false); toast('Przywrócono wcześniejszą wersję') }
  const p = noteLevel(note), due = dueCount(note)
  if (!ed) return null
  return <div className="editor">
    <header className="ed-head"><button className="ghost" title="Wszystkie notatki" onClick={() => go('notatki')}><I.ArrowLeft size={20} /></button>
      <input className="title" value={note.title} readOnly={!edit} aria-label="Tytuł notatki" onChange={e => editNote(note.id, { title: e.target.value, nameBy: 'ja' })} onBlur={e => e.target.value.trim() || renameNote(note.id, '')} />
      {edit ? <><button className="ghost" title="Zmień nazwę" onClick={() => setRen(true)}><I.Pencil size={18} /></button><input className="subj" list="przedmioty" placeholder="Przedmiot" aria-label="Przedmiot" value={note.subject} onChange={e => editNote(note.id, { subject: e.target.value })} /><datalist id="przedmioty">{Object.keys(SUBJECTS).map(s => <option key={s} value={s} />)}</datalist>
        <button className="btn" onClick={() => go('popraw', { id: note.id })}><I.Highlighter size={18} /> Popraw notatkę</button><button className="btn primary" onClick={() => mode(false)}><I.Check size={18} /> Gotowe</button></>
        : <><Tag s={note.subject} />{!hide && <><button className="btn" onClick={() => mode(true)}><I.Pencil size={17} /> Edytuj</button><button className="btn" title="Zostają same hasła, a resztę odkrywasz po kolei" onClick={() => hiding(true)}><I.EyeOff size={18} /> Zasłoń</button></>}<button className="btn" onClick={() => go('quiz', { id: note.id })}><I.BrainCircuit size={18} /> Zrób quiz</button></>}
      <button className="btn" aria-pressed={panel} title="Spis treści, postępy i zapis do pliku" onClick={() => setSettings({ panel: !panel })}><I.PanelRight size={18} /> Spis i opcje</button></header>
    {hide ? <HideBar ed={ed} side={side} setSide={x => { setShown(new Set()); setSid(x) }} kinds={kinds} setKinds={setKinds} shown={shown} setShown={setShown} onEnd={() => hiding(false)} /> : edit && <Bar ed={ed} note={note} />}
    <div className="ed-body"><div className={`desk-area kol ${hide ? 'hiding' : ''}`} ref={page}><EditorContent editor={ed} /></div>
      {panel && <aside className="ed-side">
        <details open className="toc"><summary>Spis treści</summary>{heads.length ? heads.map((h, i) => { const s = byHead(h.t); return <button key={i} className={`l${h.l}`} onClick={() => jump(h.pos)}>{s && <i className={`dot w-${s.k}`} title={KOLOR[s.k]} />}{h.t || 'Bez tytułu'}</button> }) : <p className="hint">Użyj stylu „Dział”, a rozdziały pojawią się tutaj.</p>}</details>
        <details><summary>Postęp i słabe punkty</summary>
        <section><h3>Poziom nauki: {levelName(p)}</h3><Know n={note} />{due > 0 && <p className="hint">Pytania do powtórki: {due}</p>}</section>
        <section className="wk"><h3>Mapa słabych punktów</h3>{map.length ? <>{[...map].sort((a, b) => a.p - b.p).slice(0, 6).map(s => <button key={s.sec} className="srow" title={`${KOLOR[s.k]}. Kliknij, żeby poćwiczyć ten dział`} onClick={() => go('quiz', { id: note.id, sec: s.sec })}><i className={`w-${s.k}`} /><span>{s.sec}</span><b>{s.seen ? `${s.p}%` : 'nowe'}</b></button>)}{map.length > 6 && <p className="hint">Pokazuję 6 najsłabszych z {map.length}. Kolory wszystkich są w spisie treści.</p>}</> : <button className="link" onClick={() => ensureQuestions(note.id)}><I.Map size={16} /> Pokaż mapę</button>}</section>
        </details>
        <details className="acts"><summary>Plik i opcje</summary><button className="link" onClick={() => go('popraw', { id: note.id })}><I.Highlighter size={16} /> Popraw notatkę</button><button className="link" onClick={() => go('esej', { id: note.id })}><I.Feather size={16} /> Zmień na styl eseju</button><div className="pc"><h3>Na pulpicie</h3>{get().db.settings.desk ? <><p className="hint file">{file ? file.replace(/\\/g, ' / ') : 'Plik Worda pojawi się za chwilę.'}</p><button className="link" onClick={() => window.api.deskOpen(note.id)}><I.FolderOpen size={16} /> Pokaż w folderze</button></> : <p className="hint">Wyłączone w Ustawieniach.</p>}</div><h3>Zapisz jako</h3><div className="row"><button className="btn small" onClick={() => save('docx')}>Word</button><button className="btn small pc" onClick={() => save('pdf')}>PDF</button><button className="btn small" onClick={() => save('md')}>Tekst</button></div>
          <button className="link pc" onClick={() => go('sciaga', { id: note.id })}><I.ScrollText size={16} /> Ściąga na jedną stronę</button><button className="link pc" onClick={() => go('fiszki', { ids: [note.id], back: 'notatka' })}><I.Scissors size={16} /> Fiszki do druku</button><button className="link" onClick={share}><I.Package size={16} /> Paczka dla znajomych</button><button className="link" onClick={() => setVers(true)}><I.History size={16} /> Wcześniejsze wersje ({note.versions?.length || 0})</button><button className="link danger" onClick={() => removeNote(note.id)}><I.Trash2 size={16} /> Usuń notatkę</button><p className="hint">{words.toLocaleString('pl-PL')} słów. Zmiany zapisują się same.</p></details>
      </aside>}</div>
    {ren && <RenameNote note={note} onSave={t => renameNote(note.id, t)} onClose={() => setRen(false)} />}
    {vers && <Dialog title="Wcześniejsze wersje" onClose={() => setVers(false)}>{note.versions?.length ? <ul className="plain">{note.versions.map((v, i) => <li key={i}><span><b>{v.label}</b><br /><small>{new Date(v.at).toLocaleString('pl-PL')}</small></span><button className="btn small" onClick={() => restore(v)}>Przywróć</button></li>)}</ul> : <p>Program zapisze tu kopię za każdym razem, gdy zastąpisz notatkę poprawioną wersją.</p>}</Dialog>}
  </div>
}
