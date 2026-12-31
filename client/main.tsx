import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';

type Task = {id:number,title:string,done:boolean};
const filters = ['Todas','Pendentes','Concluídas'];
function App(){
  const [tasks,setTasks]=useState<Task[]|null>(null);
  const [title,setTitle]=useState('');
  const [edit,setEdit]=useState<Task|null>(null);
  const [filter,setFilter]=useState(0);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');

  function reset(){
    setEdit(null);
    setTitle('');
  }
  async function send(path='tasks',method='GET',body?:unknown){
    setBusy(true);
    setError('');
    try {
      const response=await fetch('/api/'+path,{
        method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
      });
      if(response.status===401){
        setTasks(null);
        reset();
        setFilter(0);
        if(path==='login') setError('Senha incorreta.');
        else if(tasks) setError('Sua sessão expirou. Entre novamente.');
        return;
      }
      if(response.status===429) throw Error('Muitas tentativas. Aguarde alguns minutos.');
      if(response.status===409) throw Error('Limite de 500 tarefas atingido.');
      if(!response.ok) throw Error('Não foi possível salvar. Atualize a página e tente novamente.');
      if(method==='GET') setTasks(await response.json());
      else {
        if(path==='logout'){setTasks(null);reset();setFilter(0);return}
        if(method==="POST" || method==="PATCH") reset();
        if(method==='POST') setFilter(0);
        await send();
      }
    }catch(e){
      setError(e instanceof Error && !(e instanceof TypeError) ? e.message : 'Falha de conexão. Atualize a página.');
    }finally{setBusy(false)}
  }
  useEffect(()=>{void send()},[]);
  const completed=tasks?.filter(t=>t.done).length??0;
  const visible=tasks?.filter(t=>filter===0||t.done===(filter===2));
  return <main>
    <header><strong><i>✓</i> Clínica Experts</strong>{tasks&&<button disabled={busy} onClick={()=>send('logout','POST')}>Sair ↗</button>}</header>
    {error&&<p role="alert">{error}</p>}
    {!tasks ? <section className="login">
      <small>ESPAÇO PESSOAL</small><h1>Minhas tarefas</h1>
      <p>Use a senha local para abrir sua lista.</p>
      <form onSubmit={event=>{
        event.preventDefault();
        const password=new FormData(event.currentTarget).get('password');
        event.currentTarget.reset();
        void send('login','POST',{password});
      }}>
        <input required type="password" name="password" autoComplete="current-password" aria-label="Senha local" placeholder="Senha local" maxLength={128}/>
        <button disabled={busy} className="primary">Entrar</button>
      </form>
    </section>:<>
      <section><small>ESPAÇO PESSOAL</small><h1>Minhas tarefas</h1>
      <p>{completed} de {tasks.length} concluídas</p>
      <progress value={completed} max={tasks.length||1} aria-label="Progresso"/>
      <form onSubmit={e=>{
        e.preventDefault();
        if(title.trim()) void send(edit?'tasks/'+edit.id:'tasks',edit?'PATCH':'POST',edit?{title:title.trim()}:{title:title.trim(),done:false});
      }}>
        <input required disabled={busy} maxLength={160} value={title} aria-label="Título da tarefa" placeholder="O que você precisa fazer?" onChange={e=>setTitle(e.target.value)}/>
        <button className="primary" disabled={busy||!title.trim()}>{edit?'Salvar':'+ Adicionar'}</button>
        {edit&&<button disabled={busy} type="button" onClick={reset}>Cancelar</button>}
      </form></section>
      <nav>{filters.map((name,i)=><button key={name} aria-pressed={filter===i} onClick={()=>setFilter(i)}>{name}</button>)}</nav>
      <section className="list">
      {!visible?.length&&<p>{tasks.length?'Nenhuma tarefa neste filtro.':'Sua lista está vazia. Adicione a primeira tarefa acima.'}</p>}
      {visible?.map(t=><article key={t.id}>
        <label><input type="checkbox" checked={t.done} disabled={busy||!!edit}
          onChange={()=>send('tasks/'+t.id,'PATCH',{done:!t.done})}/>
          <span>{t.title}</span></label>
        <button disabled={busy||!!edit} onClick={()=>{setEdit(t);setTitle(t.title);document.querySelector('form input')?.scrollIntoView({block:'center'});document.querySelector<HTMLInputElement>('form input')?.focus()}}>Editar</button>
        <button className="remove" disabled={busy||!!edit} onClick={()=>{if(confirm('Excluir “'+t.title+'”?')) void send('tasks/'+t.id,'DELETE')}}>Excluir</button>
      </article>)}</section>
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>);
