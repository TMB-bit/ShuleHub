import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, Check, ChevronDown, GraduationCap, LockKeyhole, Plus, RefreshCw, Trash2 } from 'lucide-react'
import type { Tables } from './lib/database.types'
import { supabase } from './lib/supabase'
import './SubjectsManager.css'

type CatalogSubject = Tables<'curriculum_subjects'>
type SchoolSubject = Tables<'subjects'>
type Level = 'primary' | 'secondary' | 'advanced'
type Stream = 'general' | 'vocational'

const levelLabels: Record<Level, string> = {
  primary: 'Elimu ya Msingi',
  secondary: 'Sekondari (O-Level)',
  advanced: 'Sekondari ya Juu (A-Level)',
}
const requirementLabels: Record<string, string> = {
  compulsory: 'Lazima',
  elective: 'Hiari',
  conditional: 'Lazima kwa masharti',
}
const streamLabels: Record<Stream, string> = {
  general: 'Elimu ya Jumla',
  vocational: 'Elimu ya Ufundi',
}

export default function SubjectsManager({ school, branchId }: { school: { id: string; name: string }; branchId: string }) {
  const [levels, setLevels] = useState<Level[]>([])
  const [catalog, setCatalog] = useState<CatalogSubject[]>([])
  const [selected, setSelected] = useState<SchoolSubject[]>([])
  const [level, setLevel] = useState<Level>('primary')
  const [stream, setStream] = useState<Stream>('general')
  const [subjectSearch, setSubjectSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    if (!branchId) {
      setLevels([])
      setSelected([])
      setCatalog([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [levelResult, catalogResult, selectedResult] = await Promise.all([
        supabase.from('branch_levels').select('level').eq('school_id', school.id).eq('branch_id', branchId),
        supabase.from('curriculum_subjects').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('subjects').select('*').eq('school_id', school.id).eq('branch_id', branchId),
      ])
      if (levelResult.error) throw levelResult.error
      if (catalogResult.error) throw catalogResult.error
      if (selectedResult.error) throw selectedResult.error

      const availableLevels = [...new Set((levelResult.data ?? []).map(row => row.level as Level))]
      const catalogue = catalogResult.data ?? []
      let schoolSubjects = selectedResult.data ?? []

      // Required subjects are inserted once for the level/stream being configured.
      const requiredStreams: Array<{ level: Level; stream: Stream }> = []
      if (availableLevels.includes('primary')) requiredStreams.push({ level: 'primary', stream: 'general' })
      if (availableLevels.includes('secondary')) requiredStreams.push({ level: 'secondary', stream: 'general' })
      if (availableLevels.includes('advanced')) requiredStreams.push({ level: 'advanced', stream: 'general' })
      const missing = requiredStreams.flatMap(item => catalogue
        .filter(subject => subject.level === item.level && subject.stream === item.stream && subject.requirement === 'compulsory')
        .filter(subject => !schoolSubjects.some(saved => saved.catalog_subject_id === subject.id))
        .map(subject => ({
          school_id: school.id,
          branch_id: branchId,
          catalog_subject_id: subject.id,
          level: subject.level,
          name: subject.name,
          code: subject.code,
          stream: subject.stream,
          subject_kind: subject.subject_kind,
          learning_area: subject.learning_area,
          is_compulsory: true,
          is_offered: true,
        })))
      if (missing.length) {
        const inserted = await supabase.from('subjects').insert(missing)
        if (inserted.error) throw inserted.error
      }
      const requiredOff = schoolSubjects.filter(saved => {
        const source = catalogue.find(subject => subject.id === saved.catalog_subject_id)
        return source?.requirement === 'compulsory' && !saved.is_offered
      })
      for (const saved of requiredOff) {
        const restored = await supabase.from('subjects').update({ is_offered: true, is_compulsory: true }).eq('id', saved.id)
        if (restored.error) throw restored.error
      }
      if (missing.length || requiredOff.length) {
        const refreshed = await supabase.from('subjects').select('*').eq('school_id', school.id).eq('branch_id', branchId)
        if (refreshed.error) throw refreshed.error
        schoolSubjects = refreshed.data ?? []
      }

      setLevels(availableLevels)
      setCatalog(catalogue)
      setSelected(schoolSubjects)
      setLevel(current => availableLevels.includes(current) ? current : availableLevels[0] ?? 'primary')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Imeshindikana kupakia orodha ya masomo.')
    } finally {
      setLoading(false)
    }
  }, [school.id, branchId])

  useEffect(() => { queueMicrotask(() => void load()) }, [load])

  useEffect(() => {
    if (level !== 'secondary' || stream !== 'vocational' || !catalog.length || !branchId) return
    let cancelled = false
    const addRequiredVocational = async () => {
      const required = catalog.filter(item => item.level === 'secondary' && item.stream === 'vocational' && item.requirement === 'compulsory')
      const missing = required.filter(item => !selected.some(saved => saved.catalog_subject_id === item.id)).map(item => ({
        school_id: school.id,
        branch_id: branchId,
        catalog_subject_id: item.id,
        level: item.level,
        name: item.name,
        code: item.code,
        stream: item.stream,
        subject_kind: item.subject_kind,
        learning_area: item.learning_area,
        is_compulsory: true,
        is_offered: true,
      }))
      if (missing.length) {
        setSaving(true)
        const result = await supabase.from('subjects').insert(missing)
        if (result.error) setError(result.error.message)
        else if (!cancelled) await load()
        setSaving(false)
      }
    }
    void addRequiredVocational()
    return () => { cancelled = true }
  }, [level, stream, catalog, selected, school.id, branchId, load])

  const currentCatalog = useMemo(() => catalog.filter(item =>
    item.level === level && item.stream === stream
  ), [catalog, level, stream])
  const currentSelected = useMemo(() => selected.filter(item =>
    item.level === level && item.stream === stream && item.is_offered
  ), [selected, level, stream])
  const compulsory = currentCatalog.filter(item => item.requirement === 'compulsory')
  const optional = currentSelected.filter(item => !item.is_compulsory)
  const selectedIds = new Set(currentSelected.map(item => item.catalog_subject_id))
  const choices = currentCatalog.filter(item =>
    item.requirement !== 'compulsory' &&
    !selectedIds.has(item.id) &&
    !selected.some(saved => saved.catalog_subject_id === item.id && saved.is_offered)
  )

  const filteredChoices = choices.filter(item => `${item.name} ${item.learning_area ?? ''} ${item.code ?? ''}`.toLocaleLowerCase('sw').includes(subjectSearch.trim().toLocaleLowerCase('sw')))

  const addSubject = async (itemId: string) => {
    const item = choices.find(subject => subject.id === itemId)
    if (!item || !branchId) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const existing = selected.find(saved => saved.catalog_subject_id === item.id)
      const result = existing
        ? await supabase.from('subjects').update({ is_offered: true }).eq('id', existing.id)
        : await supabase.from('subjects').insert({
            school_id: school.id,
            branch_id: branchId,
            catalog_subject_id: item.id,
            level: item.level,
            name: item.name,
            code: item.code,
            stream: item.stream,
            subject_kind: item.subject_kind,
            learning_area: item.learning_area,
            is_compulsory: false,
            is_offered: true,
          })
      if (result.error) throw result.error
      setSubjectSearch('')
      setNotice('Somo limeongezwa kwenye masomo yanayofundishwa na shule.')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Imeshindikana kuhifadhi somo.')
    } finally {
      setSaving(false)
    }
  }

  const removeSubject = async (saved: SchoolSubject) => {
    const source = catalog.find(item => item.id === saved.catalog_subject_id)
    if (saved.is_compulsory || source?.requirement === 'compulsory') return
    setSaving(true)
    setError('')
    setNotice('')
    const result = await supabase.from('subjects').update({ is_offered: false }).eq('id', saved.id)
    if (result.error) setError(result.error.message)
    else {
      setNotice('Somo limeondolewa kwenye orodha ya masomo yanayofundishwa. Historia ya matumizi yake imehifadhiwa.')
      await load()
    }
    setSaving(false)
  }

  const subjectName = (saved: SchoolSubject) =>
    catalog.find(item => item.id === saved.catalog_subject_id)?.name ?? saved.name
  const sourceFor = (saved: SchoolSubject) => catalog.find(item => item.id === saved.catalog_subject_id)

  if (!branchId) return <section className="sh-panel sh-subjects"><p>Chagua kampasi ili kusimamia masomo yake.</p></section>

  return <section className="sh-panel sh-subjects">
    <div className="sh-subjects-heading">
      <div>
        <span className="sh-eyebrow">MTAALA WA TAIFA · TIE</span>
        <h2>Masomo yanayofundishwa</h2>
        <p>Chagua ngazi na masomo ambayo kampasi ya {school.name} inatoa. Orodha ya masomo inasomwa moja kwa moja kutoka Supabase.</p>
      </div>
      <button className="sh-subject-refresh" type="button" onClick={() => void load()} disabled={loading || saving}><RefreshCw size={15}/> Sasisha</button>
    </div>

    <div className="sh-subject-controls">
      <label>Ngazi ya elimu
        <span className="sh-subject-select"><GraduationCap size={17}/><select value={level} onChange={event => { setLevel(event.target.value as Level); setStream('general'); setSubjectSearch('') }}>
          {levels.map(value => <option key={value} value={value}>{levelLabels[value]}</option>)}
        </select><ChevronDown size={15}/></span>
      </label>
      {level === 'secondary' && <label>Aina ya mtaala
        <span className="sh-subject-select"><BookOpen size={17}/><select value={stream} onChange={event => { setStream(event.target.value as Stream); setSubjectSearch('') }}>
          <option value="general">{streamLabels.general}</option>
          <option value="vocational">{streamLabels.vocational}</option>
        </select><ChevronDown size={15}/></span>
      </label>}
      <div className="sh-subject-count"><b>{currentSelected.length}</b><span>masomo/maeneo yamechaguliwa</span></div>
    </div>

    {loading ? <div className="sh-subject-loading">Inapakia masomo kutoka Supabase…</div> : !levels.length ?
      <div className="sh-subject-empty">Kampasi hii bado haijawekewa ngazi ya elimu. Ongeza ngazi kwanza kwenye sehemu ya Kampasi na matawi.</div> :
      <>
        {level === 'primary' && <div className="sh-subject-note">Kwa Standard I–II, mtaala wa TIE una maeneo jumuishi ya ujifunzaji; masomo ya Standard III–VI yanaonyeshwa pia hapa. TIE haijaweka jedwali tofauti la lazima/hiari kwa Primary, hivyo mgawanyo huu unaonyesha maeneo ya msingi na masomo ya ziada kwa usanidi wa shule.</div>}
        {level === 'advanced' && <div className="sh-subject-note">A-Level hutumia combinations za masomo 3–4 pamoja na masomo mawili ya msingi: Historia ya Tanzania na Maadili na Academic Communication. Basic Applied Mathematics ni ya masharti kwa baadhi ya wanafunzi.</div>}
        {level === 'secondary' && stream === 'vocational' && <div className="sh-subject-note">Elimu ya Ufundi ina masomo manne ya lazima na taaluma/masomo ya ziada kulingana na fani inayotolewa na shule.</div>}

        <div className="sh-subject-section">
          <div className="sh-subject-section-title"><div><h3>Masomo ya lazima</h3><p>Huongezwa moja kwa moja kulingana na mtaala wa ngazi hii.</p></div><span className="sh-subject-pill required"><LockKeyhole size={12}/> {compulsory.length} lazima</span></div>
          {compulsory.length ? <div className="sh-subject-grid">{compulsory.map(item => {
            const saved = currentSelected.find(row => row.catalog_subject_id === item.id)
            return <div className="sh-subject-card required" key={item.id}>
              <span className="sh-subject-card-icon"><Check size={16}/></span>
              <div><b>{item.name}</b><small>{item.learning_area}</small></div>
              <span className="sh-subject-tag required">Lazima</span>
              {!saved && <small className="sh-subject-saving">Inaandaliwa…</small>}
            </div>
          })}</div> : <div className="sh-subject-empty">Hakuna somo la lazima lililowekwa kwenye kundi hili.</div>}
        </div>

        <div className="sh-subject-section">
          <div className="sh-subject-section-title"><div><h3>Masomo ya hiari na ya masharti</h3><p>Ongeza masomo mengine ambayo shule yako inafundisha.</p></div><span className="sh-subject-pill">{optional.length} yamechaguliwa</span></div>
          <div className="sh-subject-add">
            <label htmlFor="sh-subject-search">Tafuta kwenye orodha kamili ya masomo ya mtaala wa TIE (Supabase)</label>
            <input id="sh-subject-search" type="search" value={subjectSearch} onChange={event => setSubjectSearch(event.target.value)} placeholder="Andika jina la somo, eneo au code…" />
            <div className="sh-subject-catalog-meta">{choices.length} masomo yanapatikana kuchaguliwa · {currentCatalog.length} jumla kwenye mtaala huu</div>
            {filteredChoices.length ? <div className="sh-subject-grid sh-subject-catalog-grid">{filteredChoices.map(item => <div className="sh-subject-card" key={item.id}>
              <span className="sh-subject-card-icon optional"><BookOpen size={16}/></span>
              <div><b>{item.name}</b><small>{item.learning_area ?? 'Somo la mtaala'} · {requirementLabels[item.requirement] ?? 'Hiari'}</small></div>
              <button type="button" className="sh-subject-catalog-add" onClick={() => void addSubject(item.id)} disabled={saving}><Plus size={15}/> Ongeza</button>
            </div>)}</div> : <div className="sh-subject-empty">{subjectSearch ? 'Hakuna somo linalolingana na utafutaji wako.' : 'Masomo yote ya kundi hili tayari yamechaguliwa.'}</div>}
          </div>
          {optional.length ? <div className="sh-subject-grid">{optional.map(saved => {
            const source = sourceFor(saved)
            const label = source?.requirement ?? 'elective'
            return <div className="sh-subject-card" key={saved.id}>
              <span className="sh-subject-card-icon optional"><BookOpen size={16}/></span>
              <div><b>{subjectName(saved)}</b><small>{source?.learning_area ?? saved.learning_area ?? 'Somo la ziada'}</small></div>
              <span className={'sh-subject-tag '+(label === 'conditional' ? 'conditional' : '')}>{requirementLabels[label] ?? 'Hiari'}</span>
              <button type="button" className="sh-subject-remove" title="Ondoa somo" onClick={() => void removeSubject(saved)} disabled={saving}><Trash2 size={15}/></button>
            </div>
          })}</div> : <div className="sh-subject-empty">Bado hujachagua masomo ya hiari kwa ngazi hii.</div>}
        </div>
        {error && <div className="sh-alert error">{error}</div>}
        {notice && <div className="sh-alert success"><Check size={15}/>{notice}</div>}
        <div className="sh-subject-foot"><LockKeyhole size={14}/> Masomo ya lazima hayawezi kuondolewa. Masomo yaliyoondolewa yanabaki kwenye historia ili kulinda matokeo na ratiba zilizokwisha hifadhiwa.</div>
      </>}
  </section>
}
