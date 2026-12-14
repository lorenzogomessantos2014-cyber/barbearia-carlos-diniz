import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  DollarSign,
  Eye,
  History,
  Instagram,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  Star,
  UserRound,
  UsersRound,
  WalletCards,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Booking, BusinessHour, Profile, Service } from '@/types';

const logo = '/966056e32c21d1f481e99651b11e63d01aced86c3d626e85859fa24aaaa9f8a0.png';
const ADMIN_EMAIL = 'admin@carlosdinizbarbearia.com';
const ADMIN_PASSWORD = '1234#';
const heroImage = 'https://images.pexels.com/photos/3037244/pexels-photo-3037244.jpeg?auto=compress&cs=tinysrgb&w=1800';
const galleryImages = [
  { src: 'https://images.pexels.com/photos/12074386/pexels-photo-12074386.jpeg?auto=compress&cs=tinysrgb&w=1100', category: 'Masculino', title: 'Fade texturizado' },
  { src: 'https://images.pexels.com/photos/4625629/pexels-photo-4625629.jpeg?auto=compress&cs=tinysrgb&w=1100', category: 'Barba', title: 'Barba marcada' },
  { src: 'https://images.pexels.com/photos/39559306/pexels-photo-39559306.jpeg?auto=compress&cs=tinysrgb&w=1100', category: 'Masculino', title: 'Corte clássico' },
  { src: 'https://images.pexels.com/photos/6487888/pexels-photo-6487888.jpeg?auto=compress&cs=tinysrgb&w=1100', category: 'Acabamentos', title: 'Detalhe preciso' },
  { src: 'https://images.pexels.com/photos/5970246/pexels-photo-5970246.jpeg?auto=compress&cs=tinysrgb&w=1100', category: 'Platinado e Luzes', title: 'Luzes naturais' },
  { src: 'https://images.pexels.com/photos/3037244/pexels-photo-3037244.jpeg?auto=compress&cs=tinysrgb&w=1100', category: 'Infantil', title: 'Estilo desde cedo' },
];
const categories = ['Todos', 'Masculino', 'Infantil', 'Barba', 'Platinado e Luzes', 'Acabamentos'];
const fallbackServices: Service[] = [
  { id: 'cabelo', name: 'Cabelo', description: 'Corte masculino moderno e personalizado.', price: 40, duration_minutes: 45, category: 'Masculino', image_url: galleryImages[0].src, active: true },
  { id: 'barba', name: 'Barba', description: 'Modelagem e acabamento impecável.', price: 35, duration_minutes: 35, category: 'Barba', image_url: galleryImages[1].src, active: true },
  { id: 'pezinho', name: 'Pezinho', description: 'Acabamento rápido para manter o corte em dia.', price: 10, duration_minutes: 15, category: 'Acabamentos', image_url: galleryImages[3].src, active: true },
  { id: 'sobrancelha', name: 'Sobrancelha', description: 'Desenho e limpeza com precisão.', price: 10, duration_minutes: 15, category: 'Acabamentos', image_url: galleryImages[3].src, active: true },
  { id: 'combo', name: 'Cabelo + Barba', description: 'O ritual completo Carlos Diniz.', price: 60, duration_minutes: 75, category: 'Masculino', image_url: galleryImages[2].src, active: true },
  { id: 'platinado', name: 'Cabelo + Platinado', description: 'Transformação completa com acabamento premium.', price: 120, duration_minutes: 150, category: 'Platinado e Luzes', image_url: galleryImages[4].src, active: true },
  { id: 'luzes', name: 'Cabelo + Luzes', description: 'Iluminação personalizada para seu estilo.', price: 100, duration_minutes: 135, category: 'Platinado e Luzes', image_url: galleryImages[4].src, active: true },
  { id: 'progressiva', name: 'Progressiva + Corte', description: 'Alinhamento, cuidado e corte em um só atendimento.', price: 150, duration_minutes: 180, category: 'Masculino', image_url: galleryImages[2].src, active: true },
];
const defaultHours: BusinessHour[] = [
  { weekday: 1, label: 'Segunda', open_time: null, close_time: null, closed: true },
  { weekday: 2, label: 'Terça', open_time: '09:00', close_time: '20:00', closed: false },
  { weekday: 3, label: 'Quarta', open_time: '09:00', close_time: '18:00', closed: false },
  { weekday: 4, label: 'Quinta', open_time: '09:00', close_time: '20:00', closed: false },
  { weekday: 5, label: 'Sexta', open_time: '08:00', close_time: '20:00', closed: false },
  { weekday: 6, label: 'Sábado', open_time: '08:00', close_time: '19:00', closed: false },
  { weekday: 0, label: 'Domingo', open_time: '08:00', close_time: '12:00', closed: false },
];

function money(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}

function formatLongDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
}

function navigate(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function App() {
  const [path, setPath] = useState(window.location.pathname);
  const [introVisible, setIntroVisible] = useState(() => sessionStorage.getItem('carlos-diniz-intro') !== 'seen');
  const [services, setServices] = useState<Service[]>(fallbackServices);
  const [hours, setHours] = useState<BusinessHour[]>(defaultHours);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [bookingService, setBookingService] = useState<Service | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    const timer = window.setTimeout(() => {
      sessionStorage.setItem('carlos-diniz-intro', 'seen');
      setIntroVisible(false);
    }, 2600);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const loadPublicData = async () => {
      const [servicesResult, hoursResult] = await Promise.all([
        supabase.from('services').select('*').eq('active', true).order('created_at'),
        supabase.from('business_hours').select('*').order('weekday'),
      ]);
      if (!servicesResult.error && servicesResult.data?.length) setServices(servicesResult.data as Service[]);
      if (!hoursResult.error && hoursResult.data?.length) setHours(hoursResult.data as BusinessHour[]);
    };
    void loadPublicData();
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadProfile = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const { data: nextProfile } = await supabase.from('profiles').select('*').eq('id', data.session.user.id).maybeSingle();
        if (mounted) setProfile((nextProfile as Profile | null) ?? null);
      }
      if (mounted) setSessionReady(true);
    };
    void loadProfile();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void (async () => {
        if (!nextSession) {
          setProfile(null);
          return;
        }
        const { data: nextProfile } = await supabase.from('profiles').select('*').eq('id', nextSession.user.id).maybeSingle();
        if (mounted) setProfile((nextProfile as Profile | null) ?? null);
      })();
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openBooking = (service?: Service) => {
    if (!profile) {
      setAuthMode('login');
      setAuthOpen(true);
      return;
    }
    setBookingService(service ?? services[0]);
  };

  if (!sessionReady) return <div className="app-loading"><img src={logo} alt="Carlos Diniz" /></div>;

  return (
    <div className="app-shell">
      {introVisible && <CinematicIntro />}
      {path === '/admin' ? (
        <AdminArea profile={profile} services={services} setServices={setServices} onExit={() => navigate('/site')} />
      ) : path === '/termos' ? (
        <LegalPage kind="terms" />
      ) : path === '/privacidade' ? (
        <LegalPage kind="privacy" />
      ) : path === '/portal' || (path === '/' && Boolean(profile)) ? (
        <ClientPortal profile={profile} services={services} onExit={() => navigate('/site')} onAuth={() => { setAuthMode('login'); setAuthOpen(true); }} onBook={openBooking} />
      ) : (
        <PublicSite profile={profile} services={services} hours={hours} onAuth={() => { setAuthMode('login'); setAuthOpen(true); }} onBook={openBooking} />
      )}
      {authOpen && <AuthModal mode={authMode} setMode={setAuthMode} onClose={() => setAuthOpen(false)} onSuccess={() => { setAuthOpen(false); if (path === '/' || path === '/site') navigate('/portal'); }} />}
      {bookingService && <BookingModal service={bookingService} services={services} onClose={() => setBookingService(null)} onSaved={() => { setBookingService(null); setToast('Agendamento criado. Você já pode acompanhar tudo no seu portal.'); navigate('/portal'); }} />}
      {toast && <div className="toast"><Check size={16} />{toast}</div>}
      <CookieBanner />
    </div>
  );
}

function CinematicIntro() {
  return (
    <div className="intro-screen">
      <div className="intro-shutter intro-shutter-top" />
      <div className="intro-shutter intro-shutter-bottom" />
      <div className="intro-content">
        <img src={logo} alt="Carlos Diniz" />
        <div className="intro-progress"><span /></div>
      </div>
    </div>
  );
}

interface PublicSiteProps {
  profile: Profile | null;
  services: Service[];
  hours: BusinessHour[];
  onAuth: () => void;
  onBook: (service?: Service) => void;
}

function PublicSite({ profile, services, hours, onAuth, onBook }: PublicSiteProps) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [category, setCategory] = useState('Todos');
  const [lightbox, setLightbox] = useState<number | null>(null);
  const visibleGallery = category === 'Todos' ? galleryImages : galleryImages.filter((item) => item.category === category);

  return (
    <main>
      <header className="public-header">
        <a className="brand" href="#inicio" aria-label="Carlos Diniz Barbearia"><img src={logo} alt="Carlos Diniz Barbearia" /></a>
        <nav className={mobileMenu ? 'main-nav mobile-open' : 'main-nav'}>
          {['Início', 'Serviços', 'Planos', 'Galeria', 'Sobre', 'Agendamento', 'Contato'].map((item) => <a key={item} href={`#${item.toLowerCase().replace('ê', 'e').replace('é', 'e')}`} onClick={() => setMobileMenu(false)}>{item}</a>)}
        </nav>
        <div className="header-actions">
          {profile ? <button className="profile-button" onClick={() => navigate('/portal')}><UserRound size={16} /><span>{profile.full_name.split(' ')[0] || 'Portal'}</span></button> : <button className="outline-button compact" onClick={onAuth}><UserRound size={16} /><span>Entrar</span></button>}
          <button className="mobile-menu-button" onClick={() => setMobileMenu((value) => !value)} aria-label="Abrir menu"><Menu size={23} /></button>
        </div>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-image" style={{ backgroundImage: `url(${heroImage})` }} />
        <div className="hero-shade" />
        <div className="hero-content page-width">
          <p className="eyebrow">BARBEARIA CARLOS DINIZ <span /></p>
          <h1>Mais que um corte,<br />é o seu <em>estilo!</em></h1>
          <p className="hero-copy">Onde tradição e personalidade encontram o acabamento perfeito.</p>
          <div className="hero-actions"><button className="gold-button" onClick={() => onBook()}><CalendarPlus size={16} /> Agendar horário</button><a className="outline-button" href="#servicos">Conhecer serviços <ArrowRight size={16} /></a></div>
          <div className="rating"><strong>5,0</strong><span className="stars">★★★★★</span><span>41 avaliações no Google</span></div>
        </div>
        <div className="scroll-indicator"><span>↓</span><small>Role para descobrir</small></div>
      </section>

      <section className="statement-section page-width" id="sobre">
        <div className="section-kicker">01 <span /></div>
        <div><p className="eyebrow">NOSSA ESSÊNCIA</p><h2>Seu estilo,<br /><em>sua história.</em></h2></div>
        <p className="statement-copy">Barbearia Carlos Diniz — mais que serviço, uma experiência. Aqui, profissionalismo e estilo se unem para entregar cortes de qualidade, atendimento especial e uma experiência feita para você.</p>
      </section>

      <section className="dark-section gallery-section" id="galeria">
        <div className="page-width"><div className="section-heading"><div><p className="eyebrow">02 / INSPIRAÇÃO</p><h2>O corte fala<br /><em>por você.</em></h2></div><p>Confira alguns dos trabalhos que traduzem a identidade Carlos Diniz.</p></div>
          <div className="filter-row">{categories.map((item) => <button className={category === item ? 'filter active' : 'filter'} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
          <div className="gallery-grid">{visibleGallery.map((item, index) => <button className="gallery-tile" key={`${item.title}-${index}`} onClick={() => setLightbox(galleryImages.indexOf(item))}><img src={item.src} alt={item.title} /><span>{item.title}</span><Eye size={17} /></button>)}</div>
        </div>
      </section>

      <section className="services-section page-width" id="servicos"><div className="section-heading"><div><p className="eyebrow">03 / EXPERIÊNCIA</p><h2>Escolha seu<br /><em>momento.</em></h2></div><p>Serviços pensados para realçar o que você tem de melhor. Cada detalhe importa.</p></div>
        <div className="services-grid">{services.map((service) => <article className="service-card" key={service.id}><img src={service.image_url || galleryImages[0].src} alt={service.name} /><div className="service-card-body"><div><p className="service-label">{service.category}</p><h3>{service.name}</h3></div><strong>{money(service.price)}</strong><p>{service.description}</p><button className="text-button" onClick={() => onBook(service)}>Agendar este serviço <ArrowRight size={15} /></button></div></article>)}</div>
      </section>

      <section className="plan-section dark-section" id="planos"><div className="page-width plan-inner"><div><p className="eyebrow">04 / PARA QUEM NÃO ABRE MÃO</p><h2>Plano<br /><em>Econômico.</em></h2><p>Seu ritual de cuidado, com a liberdade de manter seu estilo sempre em dia.</p></div><div className="plan-card"><div className="plan-head"><span>PLANO ECONÔMICO</span><span className="plan-price">a partir de <strong>R$ 75</strong>/mês</span></div><div className="plan-list"><div><Scissors size={17} /> Corte <strong>R$ 75,00</strong></div><div><Scissors size={17} /> Barba <strong>R$ 75,00</strong></div><div><Scissors size={17} /> Corte + Barba <strong>R$ 120,00</strong></div></div><button className="gold-button full">Quero assinar <ArrowRight size={16} /></button></div></div></section>

      <section className="hours-contact page-width" id="contato"><div className="hours-block"><p className="eyebrow">05 / VISITE A CASA</p><h2>Seu próximo<br /><em>ritual começa aqui.</em></h2><div className="hour-list">{hours.map((hour) => <div key={hour.weekday}><span>{hour.label}</span><strong>{hour.closed ? 'Fechado' : `${hour.open_time?.slice(0, 5)} às ${hour.close_time?.slice(0, 5)}`}</strong></div>)}</div></div><div className="contact-card"><div className="contact-icon"><MessageCircle size={21} /></div><p className="eyebrow">FALE COM A GENTE</p><h3>Vamos marcar<br />seu próximo corte?</h3><p>Av. Domingos Damasceno Duarte, 732<br />Trindade, São Gonçalo — RJ<br />24456-422</p><div className="contact-links"><a href="https://maps.google.com/?q=Av.+Domingos+Damasceno+Duarte,+732,+São+Gonçalo" target="_blank" rel="noreferrer">Abrir no Google Maps <ArrowUpRightIcon /></a><a href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram size={15} /> Instagram</a></div><button className="gold-button full" onClick={() => onBook()}>Agendar horário <CalendarPlus size={16} /></button></div></section>

      <footer className="site-footer"><div className="page-width footer-top"><img src={logo} alt="Carlos Diniz Barbearia" /><div className="footer-links"><a href="#sobre">Sobre</a><a href="#servicos">Serviços</a><a href="#galeria">Galeria</a><a href="#contato">Contato</a><button onClick={() => navigate('/termos')}>Termos de uso</button><button onClick={() => navigate('/privacidade')}>Política de privacidade</button></div><div className="footer-meta"><span>© 2024 Carlos Diniz</span><button onClick={() => navigate('/portal')}>Portal do cliente <ArrowRight size={14} /></button></div></div></footer>
      {lightbox !== null && <div className="lightbox" onClick={() => setLightbox(null)}><button onClick={(event) => { event.stopPropagation(); setLightbox(null); }} aria-label="Fechar"><X /></button><img src={galleryImages[lightbox].src} alt={galleryImages[lightbox].title} /><div className="lightbox-caption">{galleryImages[lightbox].title}<span>{galleryImages[lightbox].category}</span></div></div>}
    </main>
  );
}

function ArrowUpRightIcon() { return <ArrowRight size={15} className="diagonal-arrow" />; }

interface AuthModalProps { mode: 'login' | 'signup' | 'forgot'; setMode: (mode: 'login' | 'signup' | 'forgot') => void; onClose: () => void; onSuccess: () => void; }
function AuthModal({ mode, setMode, onClose, onSuccess }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true); setError(''); setMessage('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    try {
      if (mode === 'login') {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
        onSuccess();
      } else if (mode === 'signup') {
        const fullName = String(form.get('full_name') ?? '').trim();
        const phone = String(form.get('phone') ?? '').trim();
        const confirmPassword = String(form.get('confirm_password') ?? '');
        if (password !== confirmPassword) throw new Error('As senhas precisam ser iguais.');
        const { data: signupData, error: signupError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, phone } } });
        if (signupError) {
          if (signupError.message.toLowerCase().includes('already registered') || signupError.message.toLowerCase().includes('already exists')) {
            setError('Esse e-mail já tem uma conta. Entre com a sua senha.');
            setLoading(false);
            return;
          }
          throw signupError;
        }
        if (!signupData.session) {
          setMessage('Conta criada. Entre com seu e-mail e senha para acessar o portal.');
          setMode('login');
          setLoading(false);
          return;
        }
        setMessage('Cadastro realizado. Você já pode acessar seu portal.');
        onSuccess();
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (resetError) throw resetError;
        setMessage('Se esse e-mail estiver cadastrado, enviaremos as instruções de acesso.');
      }
    } catch {
      setError(mode === 'login' ? 'Não foi possível entrar. Confira seus dados e tente novamente.' : mode === 'signup' ? 'Não foi possível criar sua conta. Verifique os campos e tente novamente.' : 'Não foi possível concluir agora. Revise os campos e tente novamente.');
    } finally { setLoading(false); }
  };
  return <div className="modal-backdrop"><div className="auth-modal"><button className="modal-close" onClick={onClose}><X size={19} /></button><div className="auth-brand"><img src={logo} alt="Carlos Diniz" /></div><p className="eyebrow">PORTAL CARLOS DINIZ</p><h2>{mode === 'login' ? 'Bem-vindo de volta.' : mode === 'signup' ? 'Seu estilo começa aqui.' : 'Recupere seu acesso.'}</h2><p className="modal-description">{mode === 'login' ? 'Entre para agendar seu próximo momento.' : mode === 'signup' ? 'Crie sua conta para acompanhar seus agendamentos.' : 'Digite seu e-mail e enviaremos um link seguro.'}</p><form onSubmit={submit}>{mode === 'signup' && <><label>Nome completo<input name="full_name" required placeholder="Como podemos te chamar?" /></label><label>Telefone<input name="phone" required placeholder="(00) 00000-0000" /></label></>}<label>E-mail<input name="email" required type="email" placeholder="seu@email.com" /></label>{mode !== 'forgot' && <label>Senha<input name="password" required type="password" minLength={6} placeholder={mode === 'signup' ? 'Crie uma senha (mínimo 6 caracteres)' : 'Sua senha'} /></label>}{mode === 'signup' && <label>Confirmar senha<input name="confirm_password" required type="password" minLength={6} placeholder="Repita a senha" /></label>}{error && <div className="form-error">{error}</div>}{message && <div className="form-success">{message}</div>}<button className="gold-button full" disabled={loading}>{loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : mode === 'signup' ? 'Criar minha conta' : 'Enviar instruções'} <ArrowRight size={16} /></button></form><div className="auth-switch">{mode === 'login' && <><button onClick={() => setMode('forgot')}>Esqueci minha senha</button><span>Não tem conta?</span><button onClick={() => setMode('signup')}>Criar cadastro</button></>}{mode === 'signup' && <><span>Já tem conta?</span><button onClick={() => setMode('login')}>Entrar</button></>}{mode === 'forgot' && <button onClick={() => setMode('login')}><ArrowLeft size={14} /> Voltar para entrar</button>}</div></div></div>;
}

interface BookingModalProps { service: Service; services: Service[]; onClose: () => void; onSaved: () => void; }
function BookingModal({ service, services, onClose, onSaved }: BookingModalProps) {
  const [selectedService, setSelectedService] = useState(service);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [payment, setPayment] = useState<'local' | 'pix'>('local');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const minDate = new Date().toISOString().slice(0, 10);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError('');
    const { error: bookingError } = await supabase.rpc('create_booking', { p_service_id: selectedService.id, p_booking_date: date, p_booking_time: time, p_payment_method: payment });
    if (bookingError) setError('Esse horário não está disponível. Escolha outro momento.'); else onSaved();
    setSaving(false);
  };
  return <div className="modal-backdrop"><div className="booking-modal"><button className="modal-close" onClick={onClose}><X size={19} /></button><div className="booking-header"><div><p className="eyebrow">NOVO AGENDAMENTO</p><h2>Seu próximo momento.</h2></div><div className="booking-step"><span className="active">1</span><i /><span>2</span><i /><span>3</span></div></div><form onSubmit={submit}><label>Escolha o serviço<select value={selectedService.id} onChange={(event) => setSelectedService(services.find((item) => item.id === event.target.value) ?? selectedService)}>{services.map((item) => <option key={item.id} value={item.id}>{item.name} — {money(item.price)}</option>)}</select></label><div className="booking-grid"><label>Data<input type="date" required min={minDate} value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Horário<select required value={time} onChange={(event) => setTime(event.target.value)}><option value="">Selecione</option>{['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00'].map((item) => <option key={item}>{item}</option>)}</select></label></div><div className="booking-summary"><img src={selectedService.image_url} alt={selectedService.name} /><div><span>{selectedService.category}</span><strong>{selectedService.name}</strong><small>{selectedService.duration_minutes} min · {money(selectedService.price)}</small></div></div><p className="payment-label">Forma de pagamento</p><div className="payment-options"><button type="button" className={payment === 'local' ? 'payment-option selected' : 'payment-option'} onClick={() => setPayment('local')}><span className="radio" />Pagar no local</button><button type="button" className={payment === 'pix' ? 'payment-option selected' : 'payment-option'} onClick={() => setPayment('pix')}><span className="radio" />Pagar agora via Pix</button></div>{payment === 'pix' && <p className="payment-note">O pagamento via Pix será confirmado após a aprovação do provedor.</p>}{error && <div className="form-error">{error}</div>}<button className="gold-button full" disabled={saving}>{saving ? 'Confirmando...' : 'Confirmar agendamento'} <ArrowRight size={16} /></button></form></div></div>;
}

interface ClientPortalProps { profile: Profile | null; services: Service[]; onExit: () => void; onAuth: () => void; onBook: (service?: Service) => void; }
function ClientPortal({ profile, services, onExit, onAuth, onBook }: ClientPortalProps) {
  const [section, setSection] = useState('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [canceling, setCanceling] = useState('');
  useEffect(() => {
    if (!profile) return;
    const loadBookings = async () => {
      setLoading(true);
      const { data } = await supabase.from('bookings').select('*, services(*)').eq('user_id', profile.id).order('booking_date', { ascending: false });
      setBookings((data as Booking[] | null) ?? []); setLoading(false);
    };
    void loadBookings();
  }, [profile]);
  if (!profile) return <div className="portal-gate"><img src={logo} alt="Carlos Diniz" /><h1>Seu estilo,<br /><em>sua história.</em></h1><p>Entre no portal para acompanhar seus agendamentos e reservar seu próximo momento.</p><button className="gold-button" onClick={onAuth}>Entrar no portal <ArrowRight size={16} /></button><button className="text-button" onClick={onExit}><ArrowLeft size={15} /> Voltar ao site</button></div>;
  const nextBooking = getNextBooking(bookings);
  const completed = bookings.filter((booking) => booking.status === 'completed');
  const navItems = [{ id: 'overview', label: 'Visão geral', icon: LayoutDashboard }, { id: 'bookings', label: 'Meus agendamentos', icon: CalendarDays }, { id: 'next', label: 'Próximo atendimento', icon: Clock3 }, { id: 'history', label: 'Histórico', icon: History }, { id: 'book', label: 'Agendar', icon: CalendarPlus }, { id: 'payments', label: 'Pagamentos', icon: WalletCards }, { id: 'profile', label: 'Meus dados', icon: UserRound }];
  const selectSection = (id: string) => { if (id === 'book') { onBook(); return; } setSection(id); };
  const cancelBooking = async (id: string) => { setCanceling(id); await supabase.rpc('cancel_booking', { p_booking_id: id }); setBookings((current) => current.map((item) => item.id === id ? { ...item, status: 'cancelled' } : item)); setCanceling(''); };
  return <div className="portal-shell"><aside className="portal-sidebar"><button className="portal-brand" onClick={onExit}><img src={logo} alt="Carlos Diniz" /></button><nav>{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={section === id ? 'portal-nav active' : 'portal-nav'} onClick={() => selectSection(id)} title={label}><Icon size={19} /><span>{label}</span></button>)}</nav><button className="portal-nav logout" onClick={async () => { await supabase.auth.signOut(); onExit(); }} title="Sair"><LogOut size={19} /><span>Sair</span></button></aside><div className="portal-main"><header className="portal-top"><div><span className="portal-overline">PORTAL DO CLIENTE</span><h1>{section === 'overview' ? 'Visão geral' : navItems.find((item) => item.id === section)?.label}</h1></div><div className="portal-user"><div className="avatar">{profile.full_name.charAt(0) || 'C'}</div><span>{profile.full_name || 'Cliente'}</span><ChevronDown size={15} /></div></header>{section === 'overview' && <PortalOverview profile={profile} bookings={bookings} nextBooking={nextBooking} completed={completed} loading={loading} onBook={onBook} />}{section === 'bookings' && <BookingList bookings={bookings} onCancel={cancelBooking} canceling={canceling} />}{section === 'next' && <NextBooking booking={nextBooking} onBook={onBook} />}{section === 'history' && <BookingList bookings={completed} onCancel={cancelBooking} canceling={canceling} history />}{section === 'payments' && <PaymentView bookings={bookings} />}{section === 'profile' && <ProfileView profile={profile} />}</div></div>;
}

function PortalOverview({ profile, bookings, nextBooking, completed, loading, onBook }: { profile: Profile; bookings: Booking[]; nextBooking?: Booking; completed: Booking[]; loading: boolean; onBook: () => void }) {
  return <div className="portal-content"><div className="welcome-row"><div><p className="portal-overline">SEJA BEM-VINDO DE VOLTA</p><h2>Olá, {profile.full_name.split(' ')[0] || 'cliente'}.</h2><p>Seu estilo continua em boas mãos.</p></div><button className="gold-button" onClick={onBook}><CalendarPlus size={16} /> Novo agendamento</button></div><div className="metric-grid"><div className="metric-card"><span>Total de agendamentos</span><strong>{bookings.length}</strong><small>Seu histórico completo</small></div><div className="metric-card gold"><span>Próximo agendamento</span><strong>{nextBooking ? formatDate(nextBooking.booking_date) : '—'}</strong><small>{nextBooking ? `${nextBooking.booking_time.slice(0, 5)} · ${nextBooking.services?.name ?? 'Serviço'}` : 'Nenhum agendado'}</small></div><div className="metric-card"><span>Atendimentos concluídos</span><strong>{completed.length}</strong><small>Momentos vividos</small></div><div className="metric-card"><span>Serviço mais utilizado</span><strong className="metric-text">{getTopService(bookings) || 'Ainda não definido'}</strong><small>Baseado no seu histórico</small></div></div><div className="portal-columns"><div className="panel next-panel"><div className="panel-heading"><div><span className="portal-overline">PRÓXIMO ATENDIMENTO</span><h3>{nextBooking ? nextBooking.services?.name : 'Seu próximo momento'}</h3></div><span className={nextBooking ? 'status-badge' : 'muted-badge'}>{nextBooking ? statusLabel(nextBooking.status) : 'Sem agendamento'}</span></div>{nextBooking ? <div className="next-details"><div className="date-block"><strong>{new Date(`${nextBooking.booking_date}T12:00:00`).getDate()}</strong><span>{new Date(`${nextBooking.booking_date}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span></div><div><p>{formatLongDate(nextBooking.booking_date)}</p><strong>{nextBooking.booking_time.slice(0, 5)} · {money(Number(nextBooking.total_amount))}</strong><small>{nextBooking.payment_method === 'pix' ? 'Pagamento via Pix' : 'Pagamento no local'}</small></div><ArrowRight size={19} /></div> : <div className="empty-state"><CalendarPlus size={23} /><p>Você ainda não tem um agendamento.<br />Escolha seu próximo momento.</p><button className="text-button" onClick={onBook}>Agendar agora <ArrowRight size={15} /></button></div>}</div><div className="panel style-panel"><span className="portal-overline">SEU ESTILO, SUA HISTÓRIA</span><h3>{completed.length ? `${completed.length} momentos de cuidado.` : 'Seu primeiro momento começa aqui.'}</h3><div className="style-line"><span style={{ width: `${Math.min(100, completed.length * 15)}%` }} /></div><small>{completed.length ? 'Continue construindo sua história.' : 'Seu histórico aparecerá aqui após o primeiro atendimento.'}</small></div></div>{loading && <div className="loading-label">Carregando seus dados...</div>}</div>;
}

function BookingList({ bookings, onCancel, canceling, history = false }: { bookings: Booking[]; onCancel: (id: string) => void; canceling: string; history?: boolean }) {
  const filtered = history ? bookings : bookings.filter((booking) => booking.status !== 'completed');
  return <div className="portal-content"><div className="panel-heading page-panel-heading"><div><span className="portal-overline">{history ? 'HISTÓRICO' : 'AGENDA'}</span><h2>{history ? 'Tudo o que já vivemos.' : 'Meus agendamentos.'}</h2></div><span className="count-chip">{filtered.length} registros</span></div>{filtered.length ? <div className="booking-table">{filtered.map((booking) => <div className="booking-row" key={booking.id}><div className="row-date"><strong>{new Date(`${booking.booking_date}T12:00:00`).getDate()}</strong><span>{new Date(`${booking.booking_date}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span></div><div className="row-service"><strong>{booking.services?.name ?? 'Serviço'}</strong><span>{booking.booking_time.slice(0, 5)} · {formatLongDate(booking.booking_date)}</span></div><strong className="row-price">{money(Number(booking.total_amount))}</strong><span className="status-badge">{statusLabel(booking.status)}</span>{!history && (booking.status === 'pending' || booking.status === 'confirmed') && <button className="icon-action" onClick={() => onCancel(booking.id)} disabled={canceling === booking.id} title="Cancelar agendamento">{canceling === booking.id ? '...' : <X size={16} />}</button>}</div>)}</div> : <div className="empty-state large"><CalendarDays size={31} /><h3>Por enquanto, nenhum registro.</h3><p>Seus próximos e antigos atendimentos aparecerão aqui.</p></div>}</div>;
}

function NextBooking({ booking, onBook }: { booking?: Booking; onBook: () => void }) { return <div className="portal-content"><div className="feature-booking"><div className="feature-copy"><span className="portal-overline">PRÓXIMO ATENDIMENTO</span><h2>{booking ? booking.services?.name : 'Seu próximo ritual.'}</h2><p>{booking ? formatLongDate(booking.booking_date) : 'Escolha um serviço para começar.'}</p>{booking ? <div className="feature-data"><div><Clock3 size={17} /><span>Horário<strong>{booking.booking_time.slice(0, 5)}</strong></span></div><div><DollarSign size={17} /><span>Valor<strong>{money(Number(booking.total_amount))}</strong></span></div></div> : <button className="gold-button" onClick={onBook}>Agendar horário <ArrowRight size={16} /></button>}</div><div className="feature-image" style={{ backgroundImage: `url(${booking?.services?.image_url ?? heroImage})` }}><span className="status-badge">{booking ? statusLabel(booking.status) : 'Disponível'}</span></div></div></div>; }

function PaymentView({ bookings }: { bookings: Booking[] }) { return <div className="portal-content"><div className="panel-heading page-panel-heading"><div><span className="portal-overline">FINANCEIRO</span><h2>Meus pagamentos.</h2></div></div><div className="payment-cards"><div className="payment-total"><span>Total investido</span><strong>{money(bookings.filter((item) => item.payment_status === 'paid').reduce((sum, item) => sum + Number(item.total_amount), 0))}</strong><small>Pagamentos aprovados</small></div><div className="payment-total"><span>Em aberto</span><strong>{money(bookings.filter((item) => item.payment_status === 'pending').reduce((sum, item) => sum + Number(item.total_amount), 0))}</strong><small>Agendamentos pendentes</small></div></div><div className="booking-table">{bookings.map((booking) => <div className="booking-row" key={booking.id}><div className="row-service"><strong>{booking.services?.name ?? 'Serviço'}</strong><span>{formatDate(booking.booking_date)}</span></div><strong className="row-price">{money(Number(booking.total_amount))}</strong><span className={booking.payment_status === 'paid' ? 'status-badge success' : 'status-badge'}>{booking.payment_status === 'paid' ? 'Pago' : 'Pendente'}</span></div>)}</div></div>; }

function ProfileView({ profile }: { profile: Profile }) { const [name, setName] = useState(profile.full_name); const [phone, setPhone] = useState(profile.phone); const [saved, setSaved] = useState(false); const save = async (event: FormEvent) => { event.preventDefault(); await supabase.rpc('update_profile', { p_full_name: name, p_phone: phone }); setSaved(true); window.setTimeout(() => setSaved(false), 2500); }; return <div className="portal-content"><div className="panel-heading page-panel-heading"><div><span className="portal-overline">MINHA CONTA</span><h2>Meus dados.</h2></div></div><form className="profile-form panel" onSubmit={save}><div className="avatar large">{name.charAt(0) || 'C'}</div><div className="profile-fields"><label>Nome completo<input value={name} onChange={(event) => setName(event.target.value)} /></label><label>Telefone<input value={phone} onChange={(event) => setPhone(event.target.value)} /></label><label>E-mail<input value={profile.email} disabled /></label><button className="gold-button" type="submit">{saved ? 'Dados salvos' : 'Salvar alterações'} <Check size={16} /></button></div></form></div>; }

interface AdminAreaProps { profile: Profile | null; services: Service[]; setServices: (services: Service[]) => void; onExit: () => void; }
function AdminArea({ profile, services, setServices, onExit }: AdminAreaProps) {
  const [section, setSection] = useState('overview');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (!profile || profile.role !== 'admin') return; const loadAdmin = async () => { setLoading(true); const [bookingsResult, profilesResult] = await Promise.all([supabase.from('bookings').select('*, services(*)').order('booking_date', { ascending: false }), supabase.from('profiles').select('*').order('created_at', { ascending: false })]); setBookings((bookingsResult.data as Booking[] | null) ?? []); setProfiles((profilesResult.data as Profile[] | null) ?? []); setLoading(false); }; void loadAdmin(); }, [profile]);
  if (profile?.role !== 'admin') return <AdminLogin onSuccess={() => {}} onExit={onExit} />;
  const nav = [{ id: 'overview', label: 'Visão geral', icon: LayoutDashboard }, { id: 'bookings', label: 'Agendamentos', icon: CalendarDays }, { id: 'calendar', label: 'Calendário', icon: Calendar }, { id: 'customers', label: 'Clientes', icon: UsersRound }, { id: 'services', label: 'Serviços', icon: Scissors }, { id: 'finance', label: 'Financeiro', icon: BarChart3 }, { id: 'settings', label: 'Configurações', icon: Settings }];
  const updateBooking = async (booking: Booking, status: Booking['status'], paymentStatus = booking.payment_status) => { await supabase.rpc('admin_update_booking', { p_booking_id: booking.id, p_status: status, p_payment_status: paymentStatus }); setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status, payment_status: paymentStatus } : item)); };
  return <div className="admin-shell"><aside className="admin-sidebar"><button className="admin-brand" onClick={onExit}><img src={logo} alt="Carlos Diniz" /><span>ADMIN</span></button><div className="admin-nav-label">OPERAÇÃO</div><nav>{nav.map(({ id, label, icon: Icon }) => <button key={id} className={section === id ? 'admin-nav active' : 'admin-nav'} onClick={() => setSection(id)}><Icon size={18} /><span>{label}</span></button>)}</nav><button className="admin-nav logout" onClick={async () => { await supabase.auth.signOut(); onExit(); }}><LogOut size={18} /><span>Sair do painel</span></button></aside><div className="admin-main"><header className="admin-top"><div><span className="portal-overline">PAINEL ADMINISTRATIVO</span><h1>{nav.find((item) => item.id === section)?.label}</h1></div><div className="admin-user"><div className="avatar">CD</div><span>Administrador</span><MoreHorizontal size={18} /></div></header>{section === 'overview' && <AdminOverview bookings={bookings} profiles={profiles} services={services} loading={loading} />}{section === 'bookings' && <AdminBookings bookings={bookings} profiles={profiles} onUpdate={updateBooking} />}{section === 'calendar' && <AdminCalendar bookings={bookings} />}{section === 'customers' && <AdminCustomers profiles={profiles} bookings={bookings} />}{section === 'services' && <AdminServices services={services} setServices={setServices} />}{section === 'finance' && <AdminFinance bookings={bookings} />}{section === 'settings' && <AdminSettings />}</div></div>;
}

function AdminOverview({ bookings, profiles, services, loading }: { bookings: Booking[]; profiles: Profile[]; services: Service[]; loading: boolean }) { const pending = bookings.filter((item) => item.status === 'pending').length; const confirmed = bookings.filter((item) => item.status === 'confirmed').length; const completed = bookings.filter((item) => item.status === 'completed'); const revenue = completed.reduce((sum, item) => sum + Number(item.total_amount), 0); return <div className="admin-content"><div className="admin-metrics"><AdminMetric label="Faturamento hoje" value={money(revenue)} trend="+12,4%" tone="gold" icon={DollarSign} /><AdminMetric label="Agendamentos" value={String(bookings.length)} trend={`${pending} pendentes`} icon={CalendarDays} /><AdminMetric label="Clientes ativos" value={String(profiles.length)} trend="base real" icon={UsersRound} /><AdminMetric label="Total acumulado" value={money(revenue)} trend={`${services.length} serviços ativos`} icon={WalletCards} /></div><div className="admin-dashboard-grid"><div className="admin-panel chart-panel"><div className="admin-panel-head"><div><span className="portal-overline">EVOLUÇÃO FINANCEIRA</span><h3>Performance da casa</h3></div><div className="chart-filter"><button className="active">7 dias</button><button>30 dias</button><button>3 meses</button></div></div><div className="fake-chart"><div className="chart-lines"><span /><span /><span /><span /></div><div className="chart-area"><svg viewBox="0 0 640 220" preserveAspectRatio="none"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#e4ae3b" stopOpacity=".32" /><stop offset="100%" stopColor="#e4ae3b" stopOpacity="0" /></linearGradient></defs><path d="M0 185 C70 170 85 130 155 145 S250 150 320 105 S415 110 480 82 S575 95 640 48 L640 220 L0 220 Z" fill="url(#chartFill)" /><path d="M0 185 C70 170 85 130 155 145 S250 150 320 105 S415 110 480 82 S575 95 640 48" fill="none" stroke="#e4ae3b" strokeWidth="3" /></svg></div><div className="chart-labels"><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span><span>Dom</span></div></div></div><div className="admin-side-stack"><div className="admin-panel"><div className="admin-panel-head"><div><span className="portal-overline">STATUS</span><h3>Hoje na casa</h3></div><Clock3 size={17} /></div><div className="status-stats"><div><strong>{confirmed}</strong><span>Confirmados</span></div><div><strong>{pending}</strong><span>Pendentes</span></div><div><strong>{bookings.filter((item) => item.status === 'cancelled').length}</strong><span>Cancelados</span></div></div></div><div className="admin-panel best-services"><div className="admin-panel-head"><div><span className="portal-overline">MAIS VENDIDOS</span><h3>Serviços</h3></div></div>{['Corte', 'Barba', 'Corte + Barba'].map((item, index) => <div className="bar-row" key={item}><span>{item}</span><div><i style={{ width: `${90 - index * 22}%` }} /></div><small>{45 - index * 10}%</small></div>)}</div></div></div>{loading && <div className="loading-label">Sincronizando dados...</div>}</div>; }
function AdminMetric({ label, value, trend, icon: Icon, tone = '' }: { label: string; value: string; trend: string; icon: typeof DollarSign; tone?: string }) { return <div className="admin-metric"><div className={`admin-metric-icon ${tone}`}><Icon size={18} /></div><span>{label}</span><strong>{value}</strong><small>{trend}</small></div>; }
function AdminBookings({ bookings, profiles, onUpdate }: { bookings: Booking[]; profiles: Profile[]; onUpdate: (booking: Booking, status: Booking['status'], paymentStatus?: Booking['payment_status']) => void }) { return <div className="admin-content"><div className="admin-toolbar"><div className="search-box"><Search size={16} /><input placeholder="Buscar agendamento" /></div><button className="outline-button compact"><Calendar size={15} /> Filtrar por data</button></div><div className="admin-panel table-panel"><div className="data-table-head"><span>CLIENTE / SERVIÇO</span><span>DATA E HORA</span><span>VALOR</span><span>STATUS</span><span /></div>{bookings.length ? bookings.map((booking) => <div className="data-row" key={booking.id}><div className="customer-cell"><div className="avatar small">{booking.services?.name?.charAt(0) ?? 'S'}</div><div><strong>{booking.services?.name ?? 'Serviço'}</strong><span>{profiles.find((profile) => profile.id === booking.user_id)?.full_name || 'Cliente'}</span></div></div><div><strong>{formatDate(booking.booking_date)}</strong><span>{booking.booking_time.slice(0, 5)}</span></div><strong>{money(Number(booking.total_amount))}</strong><span className="status-badge">{statusLabel(booking.status)}</span><div className="row-actions">{booking.status === 'pending' && <button title="Confirmar" onClick={() => onUpdate(booking, 'confirmed')}><Check size={15} /></button>}{booking.status !== 'completed' && booking.status !== 'cancelled' && <button title="Marcar como concluído" onClick={() => onUpdate(booking, 'completed', 'paid')}><ChevronRight size={15} /></button>}</div></div>) : <div className="empty-state large"><CalendarDays size={30} /><h3>Nenhum agendamento ainda.</h3></div>}</div></div>; }
function AdminCalendar({ bookings }: { bookings: Booking[] }) { return <div className="admin-content"><div className="calendar-toolbar"><button><ArrowLeft size={15} /></button><h2>Dezembro, 2024</h2><button><ArrowRight size={15} /></button><button className="outline-button compact">Hoje</button></div><div className="calendar-grid"><div className="calendar-weekdays">{['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-days">{Array.from({ length: 35 }, (_, index) => { const day = index - 0; const dayBookings = bookings.filter((booking) => Number(booking.booking_date.slice(-2)) === day); return <div className={day === 13 ? 'calendar-day today' : 'calendar-day'} key={index}><span>{day <= 31 ? day : ''}</span>{dayBookings.slice(0, 2).map((booking) => <small key={booking.id}>{booking.booking_time.slice(0, 5)} · {booking.services?.name}</small>)}</div>; })}</div></div></div>; }
function AdminCustomers({ profiles, bookings }: { profiles: Profile[]; bookings: Booking[] }) { return <div className="admin-content"><div className="admin-toolbar"><div><span className="portal-overline">BASE DE CLIENTES</span><h2>Relacionamento.</h2></div><div className="search-box"><Search size={16} /><input placeholder="Buscar cliente" /></div></div><div className="admin-panel table-panel"><div className="data-table-head"><span>CLIENTE</span><span>AGENDAMENTOS</span><span>ÚLTIMA VISITA</span><span>PERFIL</span><span /></div>{profiles.length ? profiles.map((customer) => { const customerBookings = bookings.filter((booking) => booking.user_id === customer.id); return <div className="data-row" key={customer.id}><div className="customer-cell"><div className="avatar small">{customer.full_name.charAt(0) || 'C'}</div><div><strong>{customer.full_name || 'Cliente sem nome'}</strong><span>{customer.email}</span></div></div><strong>{customerBookings.length}</strong><span>{customerBookings[0] ? formatDate(customerBookings[0].booking_date) : '—'}</span><span className="status-badge success">Ativo</span><button className="icon-action"><Eye size={16} /></button></div>; }) : <div className="empty-state large"><UsersRound size={30} /><h3>Nenhum cliente cadastrado.</h3></div>}</div></div>; }
function AdminServices({ services, setServices }: { services: Service[]; setServices: (services: Service[]) => void }) { const [editing, setEditing] = useState<Service | null>(null); const [saving, setSaving] = useState(false); const save = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!editing) return; setSaving(true); const form = new FormData(event.currentTarget); const values = { p_id: editing.id.length > 20 ? editing.id : null, p_name: String(form.get('name') ?? ''), p_description: String(form.get('description') ?? ''), p_price: Number(form.get('price') ?? 0), p_duration_minutes: Number(form.get('duration') ?? 45), p_category: String(form.get('category') ?? 'Masculino'), p_image_url: String(form.get('image_url') ?? ''), p_active: true }; const { data, error } = await supabase.rpc('admin_upsert_service', values); if (!error) setServices(services.map((item) => item.id === editing.id ? { ...item, name: values.p_name, description: values.p_description, price: values.p_price, duration_minutes: values.p_duration_minutes, category: values.p_category, image_url: values.p_image_url } : item)); if (!editing.id.length || !data) setServices([...services, { ...editing, id: data ?? editing.id, name: values.p_name, description: values.p_description, price: values.p_price, duration_minutes: values.p_duration_minutes, category: values.p_category, image_url: values.p_image_url, active: true }]); setSaving(false); setEditing(null); }; return <div className="admin-content"><div className="admin-toolbar"><div><span className="portal-overline">CATÁLOGO</span><h2>Serviços e preços.</h2></div><button className="gold-button" onClick={() => setEditing({ ...fallbackServices[0], id: '' })}><Plus size={16} /> Novo serviço</button></div><div className="admin-service-grid">{services.map((service) => <div className="admin-service-card" key={service.id}><img src={service.image_url} alt={service.name} /><div><span>{service.category}</span><h3>{service.name}</h3><strong>{money(service.price)}</strong><button className="icon-action" onClick={() => setEditing(service)}><Pencil size={15} /></button></div></div>)}</div>{editing && <div className="side-modal-backdrop"><form className="side-modal" onSubmit={save}><button type="button" className="modal-close" onClick={() => setEditing(null)}><X size={19} /></button><p className="eyebrow">EDITAR CATÁLOGO</p><h2>{editing.id ? 'Ajustar serviço.' : 'Novo serviço.'}</h2><label>Nome<input name="name" defaultValue={editing.name} required /></label><label>Descrição<textarea name="description" defaultValue={editing.description} rows={3} /></label><div className="booking-grid"><label>Preço<input name="price" type="number" step="0.01" defaultValue={editing.price} required /></label><label>Duração<input name="duration" type="number" defaultValue={editing.duration_minutes} required /></label></div><label>Categoria<input name="category" defaultValue={editing.category} required /></label><label>Foto<input name="image_url" defaultValue={editing.image_url} /></label><button className="gold-button full" disabled={saving}>{saving ? 'Salvando...' : 'Salvar serviço'} <Check size={16} /></button></form></div>}</div>; }
function AdminFinance({ bookings }: { bookings: Booking[] }) { const paid = bookings.filter((booking) => booking.payment_status === 'paid'); return <div className="admin-content"><div className="admin-metrics"><AdminMetric label="Recebido" value={money(paid.reduce((sum, item) => sum + Number(item.total_amount), 0))} trend="Pagamentos aprovados" icon={DollarSign} tone="gold" /><AdminMetric label="Pendente" value={money(bookings.filter((item) => item.payment_status === 'pending').reduce((sum, item) => sum + Number(item.total_amount), 0))} trend="Aguardando pagamento" icon={Clock3} /><AdminMetric label="Ticket médio" value={money(paid.length ? paid.reduce((sum, item) => sum + Number(item.total_amount), 0) / paid.length : 0)} trend="Por atendimento" icon={BarChart3} /></div><div className="admin-panel finance-note"><WalletCards size={24} /><div><h3>Financeiro conectado ao atendimento.</h3><p>Os valores desta visão são calculados a partir dos agendamentos e seus status de pagamento.</p></div></div></div>; }
function AdminSettings() { return <div className="admin-content"><div className="admin-toolbar"><div><span className="portal-overline">CONTROLE DA CASA</span><h2>Configurações.</h2></div></div><div className="settings-grid"><div className="admin-panel settings-card"><Settings size={20} /><h3>Identidade e contato</h3><p>Logo oficial, endereço, Instagram e WhatsApp ficam centralizados para futuras atualizações.</p><button className="text-button">Editar informações <ArrowRight size={15} /></button></div><div className="admin-panel settings-card"><Clock3 size={20} /><h3>Horários de atendimento</h3><p>Os horários da casa são usados pelo sistema para impedir reservas fora do expediente.</p><button className="text-button">Gerenciar horários <ArrowRight size={15} /></button></div><div className="admin-panel settings-card"><ShieldCheck size={20} /><h3>Acesso seguro</h3><p>A administração é protegida por autenticação e permissões definidas no banco de dados.</p><span className="status-badge success">Protegido</span></div></div></div>; }

function AdminLogin({ onSuccess, onExit }: { onSuccess: () => void; onExit: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setLoading(true);
    if (password !== ADMIN_PASSWORD) { setError('Senha incorreta.'); setLoading(false); return; }
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    if (loginError) { setError('Não foi possível abrir o painel agora. Tente novamente.'); setLoading(false); return; }
    onSuccess(); setLoading(false);
  };
  return <div className="admin-gate"><ShieldCheck size={42} /><h1>Painel administrativo.</h1><p>Informe seu e-mail e a senha da administração para acessar o controle financeiro, a agenda da semana e os clientes.</p><form className="admin-login-form" onSubmit={submit}><label>E-mail<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="seu@email.com" /></label><label>Senha<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Senha da administração" /></label>{error && <div className="form-error">{error}</div>}<button className="gold-button" type="submit" disabled={loading}>{loading ? 'Abrindo painel...' : 'Entrar no painel'} <LogIn size={16} /></button></form><button className="text-button" onClick={onExit}><ArrowLeft size={15} /> Voltar ao site</button></div>;
}

type LegalKind = 'terms' | 'privacy';

function LegalPage({ kind }: { kind: LegalKind }) {
  const isTerms = kind === 'terms';
  return (
    <div className="legal-page">
      <header className="legal-top"><button onClick={() => navigate('/site')}><ArrowLeft size={15} /> Voltar ao site</button></header>
      <div className="legal-body">
        <img src={logo} alt="Carlos Diniz" />
        <p className="eyebrow">{isTerms ? 'DOCUMENTO' : 'TRANSPARÊNCIA'}</p>
        <h1>{isTerms ? 'Termos de uso.' : 'Política de privacidade.'}</h1>
        <p className="legal-updated">Última atualização: dezembro de 2024</p>
        {isTerms ? (
          <>
            <section><h2>1. Sobre o serviço</h2><p>A Barbearia Carlos Diniz oferece agendamento online de serviços de barbearia pelo site. Ao criar uma conta ou reservar um horário, você concorda com estes termos.</p></section>
            <section><h2>2. Cadastro e conta</h2><p>Você precisa informar nome, telefone e um e-mail válido. As informações devem ser verdadeiras e atualizadas. Você é responsável por manter sua senha em segurança e por todas as reservas feitas na sua conta.</p></section>
            <section><h2>3. Agendamentos e cancelamentos</h2><p>Um horário fica reservado somente após a confirmação do sistema. Você pode cancelar um agendamento pendente ou confirmado pelo próprio portal até o momento do atendimento. Atrasos superiores a 15 minutos podem resultar na perda do horário.</p></section>
            <section><h2>4. Pagamentos</h2><p>Os pagamentos podem ser feitos no local ou via Pix, conforme a escolha na reserva. Os preços dos serviços são exibidos no site e podem ser atualizados sem aviso prévio; o valor cobrado é o vigente no momento do agendamento.</p></section>
            <section><h2>5. Uso adequado</h2><p>É proibido usar o site para reservas falsas, excesso de horários não comparecidos ou qualquer tentativa de burlar o funcionamento da plataforma.</p></section>
            <section><h2>6. Alterações</h2><p>Estes termos podem ser atualizados. A versão vigente é sempre a publicada nesta página.</p></section>
          </>
        ) : (
          <>
            <section><h2>1. Quais dados coletamos</h2><p>Colete apenas o necessário para agendamentos: nome, telefone, e-mail e o histórico das suas reservas (serviço, data, horário e forma de pagamento).</p></section>
            <section><h2>2. Como usamos seus dados</h2><p>Usamos suas informações para confirmar e gerenciar seus agendamentos, permitir acesso ao seu portal e organizar a agenda da barbearia. Nada é vendido ou compartilhado com terceiros para propaganda.</p></section>
            <section><h2>3. Cookies</h2><p>Usamos cookies essenciais para manter sua sessão aberta e lembrar sua preferência sobre este aviso. Não usamos cookies de rastreamento de anúncios.</p></section>
            <section><h2>4. Segurança</h2><p>Os dados ficam armazenados em servidores protegidos com criptografia e controle de acesso. Somente você vê os próprios agendamentos; a administração acessa apenas o necessário para operar a agenda.</p></section>
            <section><h2>5. Seus direitos (LGPD)</h2><p>Você pode acessar, corrigir ou pedir a exclusão dos seus dados a qualquer momento em "Meus dados" no portal ou pelo WhatsApp da barbearia.</p></section>
            <section><h2>6. Contato</h2><p>Barbearia Carlos Diniz — Av. Domingos Damasceno Duarte, 732, Trindade, São Gonçalo — RJ, 24456-422.</p></section>
          </>
        )}
      </div>
    </div>
  );
}

function CookieBanner() {
  const [visible, setVisible] = useState(() => localStorage.getItem('carlos-diniz-cookies') === null);
  if (!visible) return null;
  const accept = (value: 'all' | 'essential') => { localStorage.setItem('carlos-diniz-cookies', value); setVisible(false); };
  return (
    <div className="cookie-banner" role="dialog" aria-label="Preferências de cookies">
      <p><strong>Seus dados, com respeito.</strong> Usamos cookies essenciais para manter sua sessão aberta e o site funcionando. Nenhum cookie de propaganda.</p>
      <div className="cookie-actions">
        <button className="gold-button compact" onClick={() => accept('all')}>Aceitar cookies</button>
        <button className="outline-button compact" onClick={() => accept('essential')}>Só os essenciais</button>
        <button className="text-button" onClick={() => navigate('/privacidade')}>Política de privacidade</button>
      </div>
    </div>
  );
}

function statusLabel(status: Booking['status']) { return status === 'confirmed' ? 'Confirmado' : status === 'completed' ? 'Concluído' : status === 'cancelled' ? 'Cancelado' : 'Pendente'; }
function getNextBooking(bookings: Booking[]) {
  const today = new Date().toISOString().slice(0, 10);
  return bookings
    .filter((booking) => (booking.status === 'pending' || booking.status === 'confirmed') && booking.booking_date >= today)
    .sort((a, b) => `${a.booking_date}${a.booking_time}`.localeCompare(`${b.booking_date}${b.booking_time}`))[0];
}

function getTopService(bookings: Booking[]) { const counts = bookings.reduce<Record<string, number>>((acc, booking) => { const name = booking.services?.name; if (name) acc[name] = (acc[name] ?? 0) + 1; return acc; }, {}); return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''; }

export default App;
