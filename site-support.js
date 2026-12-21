(() => {
  "use strict";
  if (document.getElementById("skSupportDialog")) return;
  const trigger = document.querySelector("[data-sk-support]");
  if (!trigger) return;
  const iban = "NL79 INGB 0005 6644 65";
  const dict = {
    nl: {
      title:"Steun Schaakkanaal", tile:"Vrijwillige bijdrage aan Schaakkanaal",
      intro:"Schaakkanaal is ontstaan vanuit mijn passie voor schaken en het plezier om mijn kennis met anderen te delen.",
      access:"Ik vind het belangrijk dat iedereen toegang heeft tot kwalitatief goed schaakmateriaal, ongeacht zijn of haar financiële mogelijkheden.",
      appreciation:"Donaties zijn volledig vrijwillig, maar worden enorm gewaardeerd. Ze helpen mij om de website draaiende te houden, de hostingkosten te dragen en nieuwe content te blijven ontwikkelen.",
      noBenefits:"Een donatie is geen betaling voor een product of dienst en geeft geen recht op aanvullende voordelen.",
      welcome:"Of je nu doneert of niet, je bent even welkom en hebt toegang tot dezelfde functionaliteiten.",
      thanks:"Bedankt voor je betrokkenheid bij Schaakkanaal!",
      donate:"Doneer nu", choose:"Kies je betaalmethode", free:"Je bepaalt zelf het bedrag. Betalen gebeurt buiten Schaakkanaal.",
      bank:"Bankoverschrijving", name:"Tenaamstelling", description:"Omschrijving", desc:"Vrijwillige bijdrage Schaakkanaal",
      copy:"Kopieer IBAN", copied:"IBAN gekopieerd", copyFailed:"Kopiëren lukt niet; selecteer het IBAN handmatig.",
      back:"Terug", close:"Sluiten"
    },
    en: {
      title:"Support Schaakkanaal", tile:"A voluntary contribution to Schaakkanaal",
      intro:"Schaakkanaal grew out of my passion for chess and the joy of sharing my knowledge with others.",
      access:"I believe everyone should have access to high-quality chess resources, regardless of their financial circumstances.",
      appreciation:"Donations are entirely voluntary, but greatly appreciated. They help me keep the website running, cover hosting costs and continue developing new content.",
      noBenefits:"A donation is not payment for a product or service and does not entitle you to additional benefits.",
      welcome:"Whether you donate or not, you are equally welcome and have access to the same features.",
      thanks:"Thank you for being part of Schaakkanaal!",
      donate:"Donate now", choose:"Choose your payment method", free:"You choose the amount. Payment takes place outside Schaakkanaal.",
      bank:"Bank transfer", name:"Account holder", description:"Reference", desc:"Vrijwillige bijdrage Schaakkanaal",
      copy:"Copy IBAN", copied:"IBAN copied", copyFailed:"Could not copy; please select the IBAN manually.",
      back:"Back", close:"Close"
    }
  };
  const dialog = document.createElement("dialog");
  dialog.id = "skSupportDialog";
  dialog.dataset.noTranslate = "";
  dialog.setAttribute("aria-labelledby","skSupportTitle");
  dialog.innerHTML = `
    <button class="sk-support-close" type="button" aria-label="Sluiten">×</button>
    <h2 id="skSupportTitle"></h2>
    <div data-step="intro">
      <p data-copy="intro"></p><p data-copy="access"></p><p data-copy="appreciation"></p>
      <p data-copy="noBenefits"></p><p data-copy="welcome"></p><p data-copy="thanks"></p>
      <p class="sk-support-signature">— Dimitri</p>
      <button class="sk-support-primary" type="button" data-action="donate"><span aria-hidden="true">♡</span><span data-copy="donate"></span></button>
    </div>
    <div data-step="payment" hidden>
      <p data-copy="free"></p>
      <a class="sk-support-method" href="https://www.ing.nl/payreq/m/mOxubi79pgt5RXhRWtYxrzhMNxIvjiFV" target="_blank" rel="noopener noreferrer"><strong>iDEAL / Wero (ING)</strong><span aria-hidden="true">↗</span></a>
      <a class="sk-support-method" href="https://paypal.me/Schaakkanaal" target="_blank" rel="noopener noreferrer"><strong>PayPal</strong><span aria-hidden="true">↗</span></a>
      <button class="sk-support-method" type="button" data-action="bank" aria-expanded="false" aria-controls="skSupportBank"><strong data-copy="bank"></strong><span aria-hidden="true">⌄</span></button>
      <div id="skSupportBank" class="sk-support-bank" hidden>
        <p><span data-copy="name"></span><strong>Dimitri Okkerse</strong></p>
        <p>IBAN<strong id="skSupportIban"></strong></p>
        <p><span data-copy="description"></span><strong data-copy="desc"></strong></p>
        <button type="button" class="sk-support-copy" data-action="copy" data-copy="copy"></button><span class="sk-support-status" role="status"></span>
      </div>
      <button class="sk-support-back" type="button" data-action="back" data-copy="back"></button>
    </div>`;
  document.body.append(dialog);
  dialog.querySelector("#skSupportIban").textContent=iban;
  const intro=dialog.querySelector('[data-step="intro"]'), payment=dialog.querySelector('[data-step="payment"]');
  const bank=dialog.querySelector("#skSupportBank"), bankButton=dialog.querySelector('[data-action="bank"]');
  const status=dialog.querySelector(".sk-support-status"), close=dialog.querySelector(".sk-support-close");
  let step="intro";
  const getLang=()=> (window.schaakLanguage?.lang || document.documentElement.lang)==="en"?"en":"nl";
  function translate(){
    const t=dict[getLang()];
    trigger.querySelector(".sk-support-label").textContent=t.title;
    const caption=trigger.querySelector(".sk-support-tile-caption");
    if(caption)caption.textContent=t.tile;
    trigger.setAttribute("aria-label",t.title);trigger.title=t.title;
    dialog.querySelector("#skSupportTitle").textContent=step==="intro"?t.title:t.choose;
    close.setAttribute("aria-label",t.close);
    dialog.querySelectorAll("[data-copy]").forEach(el=>{el.textContent=t[el.dataset.copy]});
    status.textContent="";
  }
  function showStep(next){
    step=next;intro.hidden=next!=="intro";payment.hidden=next!=="payment";
    bank.hidden=true;bankButton.setAttribute("aria-expanded","false");translate();
    dialog.scrollTop=0;
    if(next==="payment")payment.querySelector("a").focus();else close.focus();
  }
  trigger.addEventListener("click",()=>{showStep("intro");if(!dialog.open)dialog.showModal();close.focus()});
  close.addEventListener("click",()=>dialog.close());
  dialog.querySelector('[data-action="donate"]').addEventListener("click",()=>showStep("payment"));
  dialog.querySelector('[data-action="back"]').addEventListener("click",()=>showStep("intro"));
  bankButton.addEventListener("click",()=>{bank.hidden=!bank.hidden;bankButton.setAttribute("aria-expanded",String(!bank.hidden));status.textContent=""});
  dialog.querySelector('[data-action="copy"]').addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(iban.replace(/\s/g,""));status.textContent=dict[getLang()].copied;}
    catch{status.textContent=dict[getLang()].copyFailed;}
  });
  dialog.addEventListener("click",event=>{
    if(event.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
  });
  dialog.addEventListener("close",()=>trigger.focus());
  window.addEventListener("schaak:languagechange",translate);
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  translate();
})();
