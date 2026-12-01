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

  function recoveryModal(){
    if($('mf-recovery-modal'))return;
    const wrap=document.createElement('div');wrap.id='mf-recovery-modal';wrap.className='modal-fundo aberto';
    wrap.innerHTML='<div class="modal-cartao" role="dialog" aria-modal="true" aria-labelledby="mf-recovery-title"><h3 id="mf-recovery-title">Criar nova senha</h3><p style="color:var(--ink-soft);font-size:13px">Escolha uma senha com pelo menos 6 caracteres.</p><div class="campo"><label for="mf-new-password">Nova senha</label><input id="mf-new-password" type="password" autocomplete="new-password" minlength="6"></div><div class="campo"><label for="mf-confirm-password">Confirmar senha</label><input id="mf-confirm-password" type="password" autocomplete="new-password" minlength="6"></div><div class="erro" id="mf-recovery-error" role="alert"></div><button class="modal-salvar" id="mf-recovery-submit" type="button">Salvar nova senha</button></div>';
    document.body.append(wrap);
    $('mf-recovery-submit').addEventListener('click',async()=>{
      const p=$('mf-new-password').value,q=$('mf-confirm-password').value,err=$('mf-recovery-error'),btn=$('mf-recovery-submit');
      if(p.length<6){err.textContent='A senha precisa ter pelo menos 6 caracteres.';return}
      if(p!==q){err.textContent='As senhas não são iguais.';return}
      btn.disabled=true;btn.textContent='Salvando…';
      try{const {error}=await sb.auth.updateUser({password:p});if(error)throw error;wrap.remove();alert('Senha atualizada com sucesso.')}
      catch(e){err.textContent=e?.message||'Não foi possível atualizar a senha.'}
      finally{btn.disabled=false;btn.textContent='Salvar nova senha'}
    });
    $('mf-new-password').focus();
  }
  if(typeof sb!=='undefined'&&sb?.auth)sb.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')setTimeout(recoveryModal,0)});
  // Remove the old local-only WebAuthn marker; it was not a server-verified login.
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('biometria-ativa-'))localStorage.removeItem(k)}}catch(e){}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh();
  window.addEventListener('pageshow',refresh);
})();