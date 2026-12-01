/* Meu Financeiro v60 — autenticação por senha e passkeys validadas pelo Supabase. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const feedback=(msg,ok=false)=>{const el=$('login-erro');if(!el)return;el.textContent=msg;el.style.color=ok?'var(--sage)':'var(--rust)'};
  function passkeysAvailable(){return !!(window.PublicKeyCredential&&window.isSecureContext&&(typeof sb!=='undefined'&&sb?.auth)?.signInWithPasskey)}
  function refresh(){
    const b=$('btn-passkey-login');
    if(b)b.hidden=!passkeysAvailable();
  }
  window.entrarComBiometria=async function(){
    if(!passkeysAvailable()){feedback('Este navegador ainda não oferece acesso por chave de acesso. Use e-mail e senha.');return}
    const b=$('btn-passkey-login');if(b){b.disabled=true;b.textContent='Aguardando Face ID…'}
    feedback('');
    try{
      const {error}=await sb.auth.signInWithPasskey();
      if(error)throw error;
      feedback('Acesso confirmado.',true);
    }catch(e){
      console.error(e);
      const msg=e?.message||'Não foi possível entrar com a chave de acesso.';
      feedback(msg.includes('passkey_disabled')?'O acesso por passkeys ainda precisa ser ativado no painel do Supabase.':msg);
    }finally{if(b){b.disabled=false;b.textContent='Entrar com Face ID / biometria'}}
  };
  window.recuperarSenha=async function(){
    const email=$('login-email')?.value.trim();
    if(!email||!$('login-email').checkValidity()){feedback('Digite seu e-mail para receber o link de recuperação.');$('login-email')?.focus();return}
    const b=$('btn-recuperar-senha');if(b)b.disabled=true;
    try{
      const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
      if(error)throw error;
      feedback('Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.',true);
    }catch(e){feedback(e?.message||'Não foi possível enviar o e-mail de recuperação.')}
    finally{if(b)b.disabled=false}
  };
  const original=window.abrirPerfil;
  if(typeof original==='function')window.abrirPerfil=function(){original();const b=$('btn-biometria');if(b)b.hidden=!passkeysAvailable();const note=$('nota-biometria');if(note&&!passkeysAvailable())note.textContent='Acesso por biometria disponível em navegadores compatíveis e após ativar Passkeys no Supabase.'};
  // Remove the old local-only WebAuthn marker; it was not a server-verified login.
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('biometria-ativa-'))localStorage.removeItem(k)}}catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh();
  window.addEventListener('pageshow',refresh);
})();