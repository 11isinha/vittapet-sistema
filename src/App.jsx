import { useEffect, useMemo, useState } from 'react'
import {
  Activity, CalendarDays, Cat, Check, ChevronDown, CircleHelp, Clock3,
  Dog, Heart, LayoutDashboard, LogOut, Menu, PawPrint, Plus, Search,
  ShieldCheck, Stethoscope, UserRound, Users, X, Pencil, Trash2, ArrowUpRight,
  Bell, CalendarCheck, LoaderCircle
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { formatDateTime, initials, toLocalInput } from './lib/format'

const nav = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'tutors', label: 'Tutores', icon: Users },
  { id: 'pets', label: 'Pets', icon: PawPrint },
  { id: 'appointments', label: 'Agendamentos', icon: CalendarDays }
]

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vittapet_user')) } catch { return null }
  })
  const [page, setPage] = useState('overview')
  const [mobileNav, setMobileNav] = useState(false)
  const [tutors, setTutors] = useState([])
  const [pets, setPets] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState(null)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)

  const notify = (message, type = 'success') => {
    setNotice({ message, type })
    window.setTimeout(() => setNotice(null), 3600)
  }

  const loadData = async () => {
    if (!supabase) return
    setLoading(true)
    try {
      const [t, p, a] = await Promise.all([
        supabase.rpc('listar_tutores', { p_busca: '' }),
        supabase.from('pets').select('id,tutor_id,nome,especie,raca,idade,criado_em,tutores(id,nome,telefone)').order('nome'),
        supabase.from('agendamentos').select('id,pet_id,data_agendamento,motivo,status,criado_em,pets(id,nome,especie,raca,idade,tutores(id,nome,telefone))').order('data_agendamento', { ascending: true })
      ])
      if (t.error) throw t.error
      if (p.error) throw p.error
      if (a.error) throw a.error
      setTutors(t.data || [])
      setPets(p.data || [])
      setAppointments(a.data || [])
    } catch (error) {
      console.error(error)
      notify(error.message || 'Não foi possível carregar os dados.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (user) loadData() }, [user])

  const logout = () => {
    localStorage.removeItem('vittapet_user')
    setUser(null)
    setPage('overview')
  }

  if (!user) return <Login onLogin={setUser} />

  const upcoming = appointments.filter(item => new Date(item.data_agendamento) >= new Date())
  const today = appointments.filter(item => new Date(item.data_agendamento).toDateString() === new Date().toDateString())
  const filteredTutors = tutors.filter(t => `${t.nome} ${t.email || ''} ${t.telefone || ''}`.toLowerCase().includes(search.toLowerCase()))
  const filteredPets = pets.filter(p => `${p.nome} ${p.especie} ${p.tutores?.nome || ''}`.toLowerCase().includes(search.toLowerCase()))
  const filteredAppointments = appointments.filter(a => `${a.pets?.nome || ''} ${a.pets?.tutores?.nome || ''} ${a.motivo} ${a.status}`.toLowerCase().includes(search.toLowerCase()))

  const saveTutor = async (form) => {
    const args = {
      p_nome: form.nome.trim(), p_cpf: form.cpf.trim(), p_telefone: form.telefone.trim(),
      p_email: form.email.trim() || null, p_endereco: form.endereco.trim() || null
    }
    const result = modal?.record
      ? await supabase.rpc('atualizar_tutor', { p_id: modal.record.id, ...args })
      : await supabase.rpc('cadastrar_tutor', args)
    if (result.error) throw result.error
    await loadData()
    setModal(null)
    notify(modal?.record ? 'Tutor atualizado com sucesso.' : 'Tutor cadastrado com sucesso.')
  }

  const savePet = async (form) => {
    const payload = {
      tutor_id: form.tutor_id, nome: form.nome.trim(), especie: form.especie,
      raca: form.raca.trim() || null, idade: form.idade === '' ? null : Number(form.idade)
    }
    const result = modal?.record
      ? await supabase.from('pets').update(payload).eq('id', modal.record.id)
      : await supabase.from('pets').insert(payload)
    if (result.error) throw result.error
    await loadData()
    setModal(null)
    notify(modal?.record ? 'Cadastro do pet atualizado.' : 'Pet cadastrado e associado ao tutor.')
  }

  const saveAppointment = async (form) => {
    const payload = {
      pet_id: form.pet_id, data_agendamento: new Date(form.data_agendamento).toISOString(),
      motivo: form.motivo.trim(), status: form.status
    }
    const result = modal?.record
      ? await supabase.from('agendamentos').update(payload).eq('id', modal.record.id)
      : await supabase.from('agendamentos').insert(payload)
    if (result.error) throw result.error
    await loadData()
    setModal(null)
    notify(modal?.record ? 'Agendamento atualizado.' : 'Agendamento criado.')
  }

  const removePet = async (pet) => {
    if (!confirm(`Excluir o cadastro de ${pet.nome}? Os agendamentos vinculados também serão excluídos.`)) return
    const { error } = await supabase.from('pets').delete().eq('id', pet.id)
    if (error) return notify(error.message, 'error')
    await loadData()
    notify('Pet removido.')
  }

  const removeTutor = async (tutor) => {
    if (!confirm(`Excluir ${tutor.nome}? Os pets e agendamentos vinculados também serão excluídos.`)) return
    const { error } = await supabase.from('tutores').delete().eq('id', tutor.id)
    if (error) return notify(error.message, 'error')
    await loadData()
    notify('Tutor removido.')
  }

  const removeAppointment = async (item) => {
    if (!confirm('Deseja excluir este agendamento?')) return
    const { error } = await supabase.from('agendamentos').delete().eq('id', item.id)
    if (error) return notify(error.message, 'error')
    await loadData()
    notify('Agendamento removido.')
  }

  const title = nav.find(n => n.id === page)?.label || 'Visão geral'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><PawPrint size={22}/></div><div><b>vitta<span>pet</span></b><small>GESTÃO VETERINÁRIA</small></div><button className="mobile-close" onClick={() => setMobileNav(false)}><X/></button></div>
        <div className="clinic-chip"><div className="clinic-icon"><Stethoscope size={17}/></div><div><b>Clínica VittaPet</b><small>Unidade principal</small></div><ChevronDown size={15}/></div>
        <p className="nav-caption">MENU PRINCIPAL</p>
        <nav>{nav.map(item => <button key={item.id} onClick={() => { setPage(item.id); setSearch(''); setMobileNav(false) }} className={`nav-link ${page === item.id ? 'active' : ''}`}><item.icon size={18}/><span>{item.label}</span>{item.id === 'appointments' && today.length > 0 && <i>{today.length}</i>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={18}/></div><b>Precisa de ajuda?</b><p>Consulte a documentação do sistema para saber mais.</p><a href="https://supabase.com/docs" target="_blank" rel="noreferrer">Central de ajuda <ArrowUpRight size={13}/></a></div><div className="profile"><div className="avatar">{initials(user.nome)}</div><div className="profile-info"><b>{user.nome}</b><small>{user.email}</small></div><button title="Sair" onClick={logout}><LogOut size={17}/></button></div></div>
      </aside>

      {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Fechar menu"/>}
      <main className="main-area">
        <header className="topbar"><div className="top-left"><button className="menu-toggle" onClick={() => setMobileNav(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{title}</b></div></div><div className="top-actions"><span className="today-label"><CalendarDays size={15}/>{new Intl.DateTimeFormat('pt-BR',{dateStyle:'full'}).format(new Date())}</span><button className="icon-button" title="Notificações"><Bell size={18}/><i/></button><div className="top-avatar">{initials(user.nome)}</div></div></header>
        <div className="page-wrap">
          <div className="welcome-row"><div><div className="eyebrow">SEJA BEM-VINDO(A) DE VOLTA</div><h1>{page === 'overview' ? `Olá, ${user.nome.split(' ')[0]}!` : title}</h1><p>{page === 'overview' ? 'Aqui está o resumo da sua clínica hoje.' : page === 'tutors' ? 'Organize os responsáveis e mantenha seus dados sempre atualizados.' : page === 'pets' ? 'Acompanhe os pacientes e seus respectivos tutores.' : 'Visualize e gerencie os compromissos da clínica.'}</p></div>{page !== 'overview' && <button className="primary-button" onClick={() => setModal({ type: page === 'tutors' ? 'tutor' : page === 'pets' ? 'pet' : 'appointment' })}><Plus size={17}/> {page === 'tutors' ? 'Novo tutor' : page === 'pets' ? 'Novo pet' : 'Novo agendamento'}</button>}</div>

          {page === 'overview' && <Overview user={user} tutors={tutors} pets={pets} appointments={appointments} today={today} upcoming={upcoming} setPage={setPage} setModal={setModal} />}
          {page !== 'overview' && <div className="content-card">
            <div className="table-toolbar"><div><h2>{title} cadastrados</h2><span>{page === 'tutors' ? `${tutors.length} responsáveis` : page === 'pets' ? `${pets.length} pacientes` : `${appointments.length} registros`}</span></div><div className="search-box"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar..."/></div></div>
            {loading ? <Loading/> : page === 'tutors' ? <TutorTable rows={filteredTutors} onEdit={record => setModal({type:'tutor',record})} onDelete={removeTutor}/> : page === 'pets' ? <PetTable rows={filteredPets} onView={record => setModal({type:'pet-details',record})} onEdit={record => setModal({type:'pet',record})} onDelete={removePet}/> : <AppointmentTable rows={filteredAppointments} onEdit={record => setModal({type:'appointment',record})} onDelete={removeAppointment}/>}
          </div>}
          <footer className="footer"><span>© {new Date().getFullYear()} VittaPet. Cuidado em cada detalhe.</span><span><ShieldCheck size={14}/> Gestão de dados da clínica</span></footer>
        </div>
      </main>

      {modal && (modal.type === 'pet-details' ? <PetDetails pet={modal.record} onClose={() => setModal(null)}/> : <Modal modal={modal} tutors={tutors} pets={pets} onClose={() => setModal(null)} onSave={modal.type === 'tutor' ? saveTutor : modal.type === 'pet' ? savePet : saveAppointment}/>)}
      {notice && <div className={`toast ${notice.type}`}><span>{notice.type === 'success' ? <Check size={17}/> : <X size={17}/>}</span>{notice.message}</div>}
    </div>
  )
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('helena@vittapet.com')
  const [password, setPassword] = useState('123456')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!isSupabaseConfigured) return setError('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.')
    setBusy(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('autenticar_usuario', { p_email: email.trim(), p_senha: password })
      if (rpcError) throw rpcError
      const account = data?.[0]
      if (!account) throw new Error('E-mail ou senha incorretos. Confira seus dados e tente novamente.')
      localStorage.setItem('vittapet_user', JSON.stringify(account))
      onLogin(account)
    } catch (err) { setError(err.message || 'Não foi possível entrar. Tente novamente.') }
    finally { setBusy(false) }
  }

  return( <div className="login-page"><div className="login-visual"><div className="visual-orb orb-one"/><div className="visual-orb orb-two"/><div className="visual-content"><div className="brand brand-light"><div className="brand-mark"><PawPrint size={23}/></div><div><b>vitta<span>pet</span></b><small>GESTÃO VETERINÁRIA</small></div></div><div className="visual-copy"><div className="visual-pill"><Heart size={14}/> CUIDADO QUE CONECTA</div><h1>Mais cuidado.<br/><em>Menos complicação.</em></h1><p>Uma gestão mais leve para quem dedica a vida a cuidar de outras vidas.</p><div className="visual-stats"><div><b>+ organização</b><span>na rotina da clínica</span></div><div><b>Mais tempo</b><span>para o que importa</span></div></div></div><div className="paw-decoration"><PawPrint size={180}/></div><div className="visual-foot">TECNOLOGIA COM CARINHO PARA CADA PATINHA.</div></div></div><div className="login-side"><div className="login-form-wrap"><div className="mobile-brand brand"><div className="brand-mark"><PawPrint/></div><div><b>vitta<span>pet</span></b><small>GESTÃO VETERINÁRIA</small></div></div><div className="form-heading"><span className="eyebrow">ÁREA RESTRITA</span><h2>Bem-vindo de volta!</h2><p>Entre com suas credenciais para acessar o painel da clínica.</p></div><form onSubmit={submit} className="login-form"><label>E-mail profissional</label><div className="input-wrap"><UserRound size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seuemail@clinica.com" required/></div><label>Senha</label><div className="input-wrap"><ShieldCheck size={17}/><input type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Digite sua senha" required/><button type="button" onClick={()=>setShow(!show)}>{show?'Ocultar':'Mostrar'}</button></div>{error && <div className="login-error">{error}</div>}<button className="login-submit" disabled={busy}>{busy ? <><LoaderCircle className="spin" size={18}/> Validando...</> : <>Entrar no sistema <ArrowUpRight size={17}/></>}</button></form><div className="login-note"><ShieldCheck size={15}/> Acesso protegido para a equipe da clínica</div><div className="demo-hint">Acesso de demonstração: helena@vittapet.com · 123456</div></div><div className="login-copyright">© {new Date().getFullYear()} VittaPet · Todos os direitos reservados</div></div></div>
)
}

function Overview({ user, tutors, pets, appointments, today, upcoming, setPage, setModal }) {
  const next = upcoming.slice(0, 5)
  return <div className="overview-grid">
    <section className="home-hero"><div className="home-hero-copy"><span>VITTAPET · CUIDADO EM CADA DETALHE</span><h2>Todo pet merece<br/><em>um cuidado especial.</em></h2><p>Mais organização para a clínica. Mais carinho para cada patinha.</p><button onClick={()=>setPage('pets')}>Conheça os pacientes <ArrowUpRight size={15}/></button></div><div className="home-hero-photo" aria-hidden="true"><img src="https://blog.matsudapet.com.br/wp-content/uploads/2024/04/maiores-cuidados-gato-filhote.jpg" alt="Cachorro"/><img src="https://premierpet.com.br/wp-content/uploads/2023/09/model-chamada-filhote-caseira-v1.jpg" alt="Gato"/></div></section>
    <div className="stat-grid">
      <Stat icon={Users} label="Tutores cadastrados" value={tutors.length} note="Responsáveis registrados" tint="green"/>
      <Stat icon={PawPrint} label="Pets cadastrados" value={pets.length} note="Pacientes da clínica" tint="peach"/>
      <Stat icon={CalendarCheck} label="Agendamentos hoje" value={today.length} note="Compromissos do dia" tint="blue"/>
      <Stat icon={Clock3} label="Próximos atendimentos" value={upcoming.length} note="Na agenda futura" tint="purple"/>
    </div>
    <div className="dashboard-columns"><section className="content-card agenda-card"><div className="section-heading"><div><h2>Próximos agendamentos</h2><p>Os compromissos que vêm por aí.</p></div><button className="text-button" onClick={()=>setPage('appointments')}>Ver agenda <ArrowUpRight size={14}/></button></div>{next.length ? <div className="upcoming-list">{next.map(item=><div className="upcoming-item" key={item.id}><div className="date-tile"><b>{new Date(item.data_agendamento).getDate().toString().padStart(2,'0')}</b><span>{new Intl.DateTimeFormat('pt-BR',{month:'short'}).format(new Date(item.data_agendamento)).replace('.','')}</span></div><div className="upcoming-info"><b>{item.pets?.nome || 'Pet'}</b><span>{item.motivo} · {item.pets?.tutores?.nome || 'Tutor não informado'}</span></div><div className="upcoming-time">{new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit'}).format(new Date(item.data_agendamento))}</div></div>)}</div> : <Empty icon={CalendarDays} title="Agenda tranquila por aqui" text="Cadastre um agendamento para começar."/>}</section>
    <section className="content-card quick-card"><div className="section-heading"><div><h2>Acesso rápido</h2><p>O que você precisa fazer?</p></div></div><button className="quick-action" onClick={()=>setModal({type:'tutor'})}><span className="quick-icon qi-green"><Users size={18}/></span><span><b>Cadastrar tutor</b><small>Adicionar responsável</small></span><Plus size={17}/></button><button className="quick-action" onClick={()=>setModal({type:'pet'})}><span className="quick-icon qi-peach"><PawPrint size={18}/></span><span><b>Cadastrar pet</b><small>Adicionar paciente</small></span><Plus size={17}/></button><button className="quick-action" onClick={()=>setModal({type:'appointment'})}><span className="quick-icon qi-blue"><CalendarDays size={18}/></span><span><b>Novo agendamento</b><small>Organizar atendimento</small></span><Plus size={17}/></button></section></div>
    <div className="bottom-banner"><div className="banner-icon"><Heart size={23}/></div><div><b>Um cuidado de cada vez.</b><p>Olá, {user.nome.split(' ')[0]}. Mantenha os cadastros atualizados para oferecer uma experiência ainda melhor aos pacientes e seus tutores.</p></div><PawPrint className="banner-paw" size={70}/></div>
  </div>
}

function Stat({icon:Icon,label,value,note,tint}) { return <div className="stat-card"><div className={`stat-icon ${tint}`}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong><small>{note}</small></div> }
function Loading(){return <div className="loading"><LoaderCircle className="spin" size={22}/> Carregando informações...</div>}
function Empty({icon:Icon,title,text}) { return <div className="empty-state"><div><Icon size={24}/></div><b>{title}</b><span>{text}</span></div> }

function TutorTable({rows,onEdit,onDelete}) {
  if(!rows.length) return <Empty icon={Users} title="Nenhum tutor encontrado" text="Cadastre um novo tutor ou ajuste sua busca."/>
  return <div className="table-scroll"><table><thead><tr><th>TUTOR</th><th>CONTATO</th><th>CPF</th><th>ENDEREÇO</th><th></th></tr></thead><tbody>{rows.map(t=><tr key={t.id}><td><div className="person-cell"><div className="table-avatar">{initials(t.nome)}</div><b>{t.nome}</b></div></td><td><b className="regular">{t.telefone}</b><small>{t.email || 'Sem e-mail'}</small></td><td>{t.cpf}</td><td className="muted-cell">{t.endereco || '—'}</td><td><Actions onEdit={()=>onEdit(t)} onDelete={()=>onDelete(t)}/></td></tr>)}</tbody></table></div>
}
function PetTable({rows,onView,onEdit,onDelete}) {
  if(!rows.length) return <Empty icon={PawPrint} title="Nenhum pet encontrado" text="Cadastre um paciente e associe-o a um tutor."/>
  return <div className="table-scroll"><table><thead><tr><th>PACIENTE</th><th>ESPÉCIE / RAÇA</th><th>IDADE</th><th>TUTOR RESPONSÁVEL</th><th></th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td><button type="button" className="pet-open" onClick={()=>onView(p)} aria-label={`Ver informações de ${p.nome}`}><div className="person-cell"><div className="pet-avatar">{petPhoto(p)}</div><b>{p.nome}</b></div></button></td><td><b className="regular">{p.especie}</b><small>{p.raca || 'Raça não informada'}</small></td><td>{p.idade == null ? '—' : `${p.idade} anos`}</td><td>{p.tutores?.nome || '—'}</td><td><Actions onEdit={()=>onEdit(p)} onDelete={()=>onDelete(p)}/></td></tr>)}</tbody></table></div>
}
function petPhoto(p) {
  const species = p.especie?.toLowerCase() || ''
  if (species.includes('gato')) return <img src="https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=480&h=480&fit=crop" alt={`Foto de ${p.nome}`} loading="lazy"/>
  if (species.includes('cachorro')) return <img src="https://images.unsplash.com/photo-1552053831-71594a27632d?w=480&h=480&fit=crop" alt={`Foto de ${p.nome}`} loading="lazy"/>
  return <PawPrint size={20}/>
}

function AppointmentTable({rows,onEdit,onDelete}) {
  if(!rows.length) return <Empty icon={CalendarDays} title="Nenhum agendamento encontrado" text="Crie um agendamento para organizar os atendimentos."/>
  return <div className="table-scroll"><table><thead><tr><th>DATA E HORA</th><th>PET</th><th>TUTOR</th><th>MOTIVO</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map(a=><tr key={a.id}><td><b className="regular">{formatDateTime(a.data_agendamento)}</b></td><td><b className="regular">{a.pets?.nome || '—'}</b><small>{a.pets?.especie || ''}</small></td><td>{a.pets?.tutores?.nome || '—'}</td><td>{a.motivo}</td><td><span className={`status ${a.status?.toLowerCase().replaceAll(' ','-')}`}>{a.status}</span></td><td><Actions onEdit={()=>onEdit(a)} onDelete={()=>onDelete(a)}/></td></tr>)}</tbody></table></div>
}
function Actions({onEdit,onDelete}) { return <div className="row-actions"><button title="Editar" onClick={onEdit}><Pencil size={15}/></button><button title="Excluir" onClick={onDelete}><Trash2 size={15}/></button></div> }

function PetDetails({pet,onClose}) {
  const tutor = pet.tutores || {}
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="pet-details-modal" role="dialog" aria-modal="true" aria-label={`Informações de ${pet.nome}`}>
    <button className="modal-close pet-details-close" onClick={onClose} aria-label="Fechar"><X size={19}/></button>
    <div className="pet-details-photo">{petPhoto(pet)}</div>
    <div className="pet-details-content"><span className="eyebrow">VITTAPET · PACIENTE</span><h2>{pet.nome}</h2><p className="pet-details-subtitle">Informações do cadastro</p>
      <div className="pet-info-grid"><div><small>Espécie</small><b>{pet.especie || 'Não informada'}</b></div><div><small>Raça</small><b>{pet.raca || 'Não informada'}</b></div><div><small>Idade</small><b>{pet.idade == null ? 'Não informada' : `${pet.idade} ${pet.idade === 1 ? 'ano' : 'anos'}`}</b></div><div><small>Cadastrado em</small><b>{pet.criado_em ? new Intl.DateTimeFormat('pt-BR').format(new Date(pet.criado_em)) : '—'}</b></div></div>
      <div className="pet-tutor-info"><span className="eyebrow">TUTOR RESPONSÁVEL</span><b>{tutor.nome || 'Não informado'}</b><span>{tutor.telefone || 'Telefone não informado'}</span></div>
      <button className="primary-button pet-details-done" onClick={onClose}>Fechar informações</button>
    </div>
  </section></div>
}

function Modal({modal,tutors,pets,onClose,onSave}) {
  const record=modal.record
  const [form,setForm]=useState(modal.type==='tutor'?{nome:record?.nome||'',cpf:record?.cpf||'',telefone:record?.telefone||'',email:record?.email||'',endereco:record?.endereco||''}:modal.type==='pet'?{tutor_id:record?.tutor_id||'',nome:record?.nome||'',especie:record?.especie||'Cachorro',raca:record?.raca||'',idade:record?.idade??''}:{pet_id:record?.pet_id||'',data_agendamento:toLocalInput(record?.data_agendamento)||'',motivo:record?.motivo||'',status:record?.status||'Agendado'})
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const update=(key,value)=>setForm(old=>({...old,[key]:value}))
  const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{await onSave(form)}catch(err){setError(err.message||'Não foi possível salvar.');}finally{setBusy(false)}}
  const heading=modal.type==='tutor'?(record?'Editar tutor':'Novo tutor'):modal.type==='pet'?(record?'Editar pet':'Novo pet'):(record?'Editar agendamento':'Novo agendamento')
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><div><span className="eyebrow">VITTAPET · CADASTRO</span><h2>{heading}</h2><p>Preencha os campos abaixo para salvar as informações.</p></div><button className="modal-close" onClick={onClose}><X size={19}/></button></div><form onSubmit={submit}><div className="modal-fields">
    {modal.type==='tutor'&&<><Field label="Nome completo" required><input value={form.nome} onChange={e=>update('nome',e.target.value)} required maxLength="100" placeholder="Nome do responsável"/></Field><Field label="CPF" required><input value={form.cpf} onChange={e=>update('cpf',e.target.value)} required placeholder="000.000.000-00" maxLength="14"/></Field><Field label="Telefone" required><input value={form.telefone} onChange={e=>update('telefone',e.target.value)} required placeholder="(00) 00000-0000"/></Field><Field label="E-mail"><input type="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="email@exemplo.com"/></Field><Field label="Endereço" wide><input value={form.endereco} onChange={e=>update('endereco',e.target.value)} placeholder="Rua, número, bairro e cidade"/></Field></>}
    {modal.type==='pet'&&<><Field label="Nome do pet" required><input value={form.nome} onChange={e=>update('nome',e.target.value)} required maxLength="80" placeholder="Nome do paciente"/></Field><Field label="Tutor responsável" required><select value={form.tutor_id} onChange={e=>update('tutor_id',e.target.value)} required><option value="">Selecione um tutor</option>{tutors.map(t=><option value={t.id} key={t.id}>{t.nome}</option>)}</select>{!tutors.length&&<small className="field-hint">Cadastre um tutor antes de cadastrar um pet.</small>}</Field><Field label="Espécie" required><select value={form.especie} onChange={e=>update('especie',e.target.value)}><option>Cachorro</option><option>Gato</option><option> Ave</option><option>Roedor</option><option>Réptil</option><option>Outro</option></select></Field><Field label="Raça"><input value={form.raca} onChange={e=>update('raca',e.target.value)} placeholder="Ex.: Golden Retriever"/></Field><Field label="Idade (anos)"><input type="number" min="0" max="100" value={form.idade} onChange={e=>update('idade',e.target.value)} placeholder="Ex.: 3"/></Field></>}
    {modal.type==='appointment'&&<><Field label="Pet" required><select value={form.pet_id} onChange={e=>update('pet_id',e.target.value)} required><option value="">Selecione um pet</option>{pets.map(p=><option value={p.id} key={p.id}>{p.nome} — {p.tutores?.nome||'Tutor'}</option>)}</select>{!pets.length&&<small className="field-hint">Cadastre um pet antes de agendar.</small>}</Field><Field label="Data e horário" required><input type="datetime-local" value={form.data_agendamento} onChange={e=>update('data_agendamento',e.target.value)} required/></Field><Field label="Motivo do atendimento" required wide><input value={form.motivo} onChange={e=>update('motivo',e.target.value)} required maxLength="150" placeholder="Ex.: Consulta de rotina"/></Field><Field label="Status"><select value={form.status} onChange={e=>update('status',e.target.value)}><option>Agendado</option><option>Confirmado</option><option>Concluído</option><option>Cancelado</option></select></Field></>}
    </div>{error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" disabled={busy||(modal.type==='pet'&&!tutors.length)||(modal.type==='appointment'&&!pets.length)}>{busy?<><LoaderCircle size={16} className="spin"/> Salvando...</>:<><Check size={16}/> Salvar informações</>}</button></div></form></div></div>
}
function Field({label,required,wide,children}){return <label className={`field ${wide?'field-wide':''}`}><span>{label}{required&&<i> *</i>}</span>{children}</label>}

export default App
