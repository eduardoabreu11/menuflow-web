"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFeedback } from "@/context/FeedbackContext";
import { apiFetch, getApiErrorMessage } from "@/services/api";

type Method = "PIX" | "CREDIT_CARD";
type Stage = "REQUESTED" | "CHECKOUT_READY" | "WAIT_PAYMENT" | "CARD_SCHEDULED" | "RETURN_WAIT" | "REVIEW";
type Change = {id:string;from:Method;to:Method;due:string;amount:string;stage:Stage;checkoutUrl:string|null;canCancel:boolean};
type State = {enabled:true;invoiceState:"NOT_OPEN"|"OPEN"|"REVIEW"|"IN_PROGRESS";subscriptionId:string|null;currentMethod:Method|null;due:string|null;amount:string|null;canChoose:boolean;change:Change|null};
type Choice = {target:Method;subscriptionId:string;due:string;amount:string};
const name = (v:Method) => v === "PIX" ? "PIX mensal" : "Cartão de crédito recorrente";
const date = (v:string) => v.slice(0,10).split("-").reverse().join("/");
const currency = (v:string) => Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const endpoint = "/billing/payment-method";
const secondary = "rounded-lg border border-border px-3 py-2 font-medium hover:bg-accent disabled:opacity-50";
const primary = "rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50";
const messages:Record<string,string> = {
  INVOICE_NOT_OPEN:"Ainda não existe uma mensalidade disponível para troca.",
  READY:"Consulta concluída. Confira os dados e confirme se deseja alterar.",
  CHECKOUT_READY:"Checkout preparado. Abra o Asaas para autorizar o cartão.",
  WAIT_PAYMENT:"Ainda não há confirmação financeira. Atualize após concluir o checkout.",
  CARD_SCHEDULED:"Cartão agendado para a próxima mensalidade. Seu período pago está preservado.",
  APPLIED:"Forma de pagamento alterada para cartão recorrente.",
  CARD_TO_PIX_APPLIED:"Forma de pagamento alterada para PIX. A próxima cobrança segue o calendário mensal.",
  ALREADY_APPLIED:"A alteração já foi registrada.",
  CANCELED:"Solicitação cancelada. Sua forma de pagamento anterior permanece.",
  PIX_RETURNED:"Troca cancelada. Sua fatura PIX está disponível novamente.",
  PIX_PAID:"O pagamento PIX já foi identificado. Aguarde a conciliação; não pague novamente.",
  ALREADY_FINALIZED:"O retorno ao PIX já foi registrado.",
  EXISTING_CHARGE:"Já existe uma cobrança para esta competência. Não será aberta outra cobrança.",
  ALREADY_PAID:"Esta competência já está paga. Não vamos cobrar novamente.",
  CUSTOMER_DATA_REQUIRED:"O cadastro de pagamento no Asaas está incompleto. Atualize seus dados com o suporte antes de continuar.",
  PIX_PROOF_REQUIRED:"A última mensalidade PIX precisa estar confirmada. Se você acabou de migrar do cartão, aguarde a primeira mensalidade PIX.",
  REVIEW:"A situação financeira precisa de confirmação. Não gere outro pagamento. Atualize ou fale com o suporte.",
};
function safeLink(raw:string|null){
  if(!raw)return null;
  try{
    const u=new URL(raw);
    const hosts=["sandbox.asaas.com","www.sandbox.asaas.com","asaas.com","www.asaas.com"];
    const match=u.pathname.match(/^\/(?:000\/)?checkoutSession\/show(?:\/([A-Za-z0-9_-]+))?\/?$/);
    const ids=u.searchParams.getAll("id");
    const id=match?.[1]??ids[0];
    if(u.protocol!=="https:"||!hosts.includes(u.hostname)||u.username||u.password||u.port||u.hash||
      !match||!id||!/^[-A-Za-z0-9_]+$/.test(id)||ids.length>1||(ids.length===1&&ids[0]!==id))return null;
    return u.href;
  }catch{return null;}
}

export default function AlterarPagamento({subscriptionId,onChanged,onAvailability,onInvoiceSwitch,onMutating}:{subscriptionId:string;onChanged:()=>void;onAvailability:(enabled:boolean)=>void;onInvoiceSwitch:(inProgress:boolean)=>void;onMutating?:()=>void}){
  const { confirmAction } = useFeedback();
  const [state,setState]=useState<State|null>(null);
  const [opened,setOpened]=useState(false);
  const [choice,setChoice]=useState<Method|"">("");
  const [review,setReview]=useState<Choice|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const lock=useRef(false);
  const read=useCallback(async()=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");setReview(null);
    try{
      const r=await apiFetch(endpoint,{method:"GET",cache:"no-store"});
      if(r.status===404||r.status===403){setState(null);onAvailability(false);return;}
      if(!r.ok)throw new Error(await getApiErrorMessage(r,"Não foi possível consultar a forma de pagamento"));
      const data=await r.json() as State|{enabled:false};
      if(data.enabled&&data.subscriptionId===subscriptionId){setState(data);onAvailability(true);onInvoiceSwitch(data.change!==null&&data.change.stage!=="REQUESTED");}
      else{setState(null);onAvailability(false);}
    }catch(e){setState(null);onAvailability(false);setError(e instanceof Error?e.message:"Falha ao consultar pagamento.");}
    finally{setBusy(false);lock.current=false;}
  },[subscriptionId,onAvailability,onInvoiceSwitch]);
  useEffect(()=>{void read();},[read]);

  async function act(action:"preview"|"confirm"|"refresh"|"cancel",value:Choice|{intentId:string}){
    if(lock.current||!state)return;
    const checkoutWindow=action==="confirm"&&"target" in value&&value.target==="CREDIT_CARD"?window.open("about:blank","_blank"):null;
    if(checkoutWindow)checkoutWindow.opener=null;
    if(action==="confirm"&&"target" in value&&value.target==="CREDIT_CARD")onInvoiceSwitch(true);
    if(action!=="preview") onMutating?.();
    lock.current=true;setBusy(true);setReview(null);setError("");setMessage("");
    try{
      const r=await apiFetch(endpoint,{method:"POST",body:JSON.stringify({action,...value})});
      if(!r.ok)throw new Error(await getApiErrorMessage(r,"Operação não confirmada"));
      const result=await r.json() as {decision:string;status:State};
      if(!result.status.enabled||result.status.subscriptionId!==subscriptionId)throw new Error("Assinatura alterada. Atualize a situação.");
      setState(result.status);
      onInvoiceSwitch(result.status.change!==null&&result.status.change.stage!=="REQUESTED");
      setMessage(messages[result.decision]??"Situação atualizada. Consulte os dados antes de continuar.");
      if(action==="preview"&&result.decision==="READY"&&"target" in value)setReview(value);
      if(action!=="preview"){
        setChoice("");setOpened(false);
        onChanged();
        const checkoutLink=action==="confirm"&&result.decision==="CHECKOUT_READY"?safeLink(result.status.change?.checkoutUrl??null):null;
        if(checkoutLink&&checkoutWindow&&!checkoutWindow.closed)checkoutWindow.location.replace(checkoutLink);
        else if(checkoutWindow&&!checkoutWindow.closed)checkoutWindow.close();
      }
    }catch(e){
      if(checkoutWindow&&!checkoutWindow.closed)checkoutWindow.close();
      setError(e instanceof Error?e.message:"Não foi possível confirmar a operação.");
      // Re-read the authoritative state after uncertain POST; never retry a mutation.
      try{
        const r=await apiFetch(endpoint,{method:"GET",cache:"no-store"});
        if(r.ok){const data=await r.json() as State|{enabled:false};setState(data.enabled&&data.subscriptionId===subscriptionId?data:null);onAvailability(data.enabled&&data.subscriptionId===subscriptionId);if(data.enabled&&data.subscriptionId===subscriptionId)onInvoiceSwitch(data.change!==null&&data.change.stage!=="REQUESTED");}
        else{setState(null);onAvailability(false);}
      }catch{setState(null);onAvailability(false);}
      if(action!=="preview")onChanged();
    }finally{setBusy(false);lock.current=false;}
  }

  async function confirmCancel(change: Change) {
    if(lock.current) return;
    lock.current=true; setBusy(true);
    const accepted=await confirmAction({title:change.stage==="REQUESTED"?"Cancelar solicitação?":"Cancelar troca?",description:change.stage==="REQUESTED"?"A solicitação de troca da forma de pagamento será cancelada.":"A volta ao Pix depende da confirmação do Asaas. Confira a situação antes de pagar.",type:"danger",confirmText:change.stage==="REQUESTED"?"Cancelar solicitação":"Cancelar troca"});
    lock.current=false; setBusy(false);
    if(accepted) await act("cancel",{intentId:change.id});
  }

  function preview(){
    if(!state?.subscriptionId||!state.due||!state.amount||!choice)return;
    void act("preview",{target:choice,subscriptionId:state.subscriptionId,due:state.due,amount:state.amount});
  }
  if(!state)return error?<p className="text-sm text-muted-foreground" role="status">{error} <button type="button" onClick={()=>void read()} className="underline" disabled={busy}>Atualizar</button></p>:null;
  const a=state.change;
  const current=state.currentMethod;
  const link=safeLink(a?.checkoutUrl??null);
  return (
    <section className="rounded-xl border border-border p-4 sm:p-5 space-y-4" aria-label="Forma de pagamento" aria-busy={busy}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Forma de pagamento</h3>
          <p className="mt-1 text-muted-foreground">{current?name(current):"Forma de pagamento ainda não identificada"}</p>
        </div>
        {!a&&state.invoiceState==="OPEN"&&state.canChoose&&!opened&&<button type="button" disabled={busy} className={secondary} onClick={()=>{setOpened(true);setChoice("");setReview(null);setMessage("");}}>Alterar forma de pagamento</button>}
      </div>
      {state.due&&state.amount&&<p className="text-sm">Próximo vencimento: <strong>{date(state.due)}</strong> · {currency(state.amount)}</p>}
      {a? <div className="space-y-3 rounded-lg bg-muted/40 p-3">
        <strong>{name(a.from)} → {name(a.to)}</strong>
        <p>Competência: {date(a.due)} · {currency(a.amount)}</p>
        {a.stage==="REQUESTED"?<p>Solicitação antiga registrada antes da emissão da fatura. Cancele esta solicitação para manter a forma de pagamento atual.</p>:
          a.stage==="CARD_SCHEDULED"?<p>Cartão agendado. O pagamento ainda não foi confirmado; o período já pago continua preservado.</p>:
          a.stage==="RETURN_WAIT"?<p>Cancelamento em verificação. O PIX original será liberado quando o Asaas confirmar que não há cobrança concorrente.</p>:
          a.stage==="REVIEW"?<p>Troca em revisão. Não inicie outro pagamento enquanto houver uma operação em andamento.</p>:
          <p>Conclua a autorização no Asaas e atualize a situação após retornar.</p>}
        <div className="flex flex-wrap gap-2">
          {link&&!busy&&<a href={link} target="_blank" rel="noopener noreferrer" className={primary}>Abrir checkout Asaas</a>}
          {a.stage!=="REQUESTED"&&<button type="button" disabled={busy} className={secondary} onClick={()=>void act("refresh",{intentId:a.id})}>{busy?"Consultando...":"Atualizar situação"}</button>}
          {a.canCancel&&<button type="button" disabled={busy} className={secondary} onClick={()=>void confirmCancel(a)}>Cancelar {a.stage==="REQUESTED"?"solicitação":"troca"}</button>}
        </div>
        {a.stage==="CARD_SCHEDULED"&&!a.canCancel&&<p className="text-xs text-muted-foreground">O cancelamento ficará disponível após a janela de segurança do checkout, se a cobrança continuar pendente.</p>}
      </div>:opened&&current&&state.invoiceState==="OPEN"&&state.canChoose?<div className="space-y-3">
        <fieldset disabled={busy} className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-2 font-medium">Escolha a nova forma de pagamento</legend>
          {(["PIX","CREDIT_CARD"] as const).map(m=><label key={m} className={`flex gap-3 rounded-lg border p-3 ${choice===m?"border-primary ring-2 ring-primary/20":"border-border"} ${m===current?"opacity-60":"cursor-pointer"}`}>
            <input type="radio" name="nova-forma-pagamento" checked={choice===m} disabled={m===current} onChange={()=>{setChoice(m);setReview(null);setMessage("");}}/>
            <span><strong className="block">{name(m)}</strong><span className="text-xs text-muted-foreground">{m===current?"Forma atual":m==="PIX"?"Pagamento manual a cada mês":"Cobrança automática a cada mês"}</span></span>
          </label>)}
        </fieldset>
        <div className="flex gap-2">
          <button type="button" disabled={!choice||busy||!!review} className={primary} onClick={preview}>{busy?"Consultando...":"Consultar troca"}</button>
          <button type="button" disabled={busy} className={secondary} onClick={()=>{setOpened(false);setChoice("");setReview(null);setMessage("");}}>Voltar</button>
        </div>
      </div>:state.invoiceState==="REVIEW"?<p className="text-muted-foreground">Não foi possível confirmar uma fatura disponível para alteração. Atualize a situação antes de tentar novamente.</p>:null}
      {review&&state.invoiceState==="OPEN"&&state.canChoose&&<div className="space-y-3 rounded-lg border border-primary/40 p-3">
        <h4 className="font-semibold">Confirmar alteração</h4>
        <p>Nova forma: <strong>{name(review.target)}</strong>. Valor: {currency(review.amount)}. Competência: {date(review.due)}.</p>
        <p>O plano e o período já pago serão preservados. {review.target==="CREDIT_CARD"?"O PIX atual ficará indisponível durante a troca. Você autorizará a cobrança recorrente no checkout do Asaas, com primeiro débito no vencimento indicado. Se cancelar a troca, o PIX original será restaurado após confirmação do Asaas.":"A recorrência do cartão será encerrada somente se a próxima cobrança estiver comprovadamente pendente; o PIX seguirá o calendário mensal."}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} disabled={busy} onClick={()=>void act("confirm",review)}>Confirmar alteração</button>
          <button type="button" className={secondary} disabled={busy} onClick={()=>setReview(null)}>Voltar</button>
        </div>
      </div>}
      {message&&<p role="status" className="text-sm">{message}</p>}
      {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
