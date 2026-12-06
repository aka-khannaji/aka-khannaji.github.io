(function(){
"use strict";
var N=function(b,s,d){return{b:b,s:s,d:d}};
var D={
hiring:{
 views:[
  {t:"Recruiter to offer",nodes:[
   N("Recruiter and candidate apps","Next.js 16 + React","The recruiter workspace, applicant pool, candidate drawer and the candidate's own view of an offer."),
   "JWT or SSO",
   N("FastAPI API","181 REST endpoints","Every request is checked against permission-based RBAC before it touches data."),
   "SQLAlchemy",
   N("PostgreSQL","43 tables, Alembic","Jobs, pipeline stages, candidates, interviews and offers. Schema changes ship as Alembic migrations."),
   "offer step",
   N("Offer letter","OTP e-signature","The offer composer produces PDF/A-3b letters, signed with an OTP and kept tamper-evident with SHA-256.")]},
  {t:"Interview day",nodes:[
   N("Candidate phone","Live status","Shows when and where to go, and updates live: checked in, running late, are you on your way."),
   "live updates",
   N("FastAPI API","Same backend","One backend serves the phone, the interviewer tablets and the HR tablet."),
   "live updates",
   N("Interviewer and HR tablets","Notes, panel chat, holds","Timestamped notes, quick replies to the panel, and HR can hold a slot or mark a no-show in two taps."),
   "after the call",
   N("Recording and AI summary","Transcript + summary","Recording, transcript and an AI summary arrive after the call, next to the interviewer's own notes.")]}
 ],
 why:[
  ["Permissions, not fixed roles","Access is granted as fine-grained permissions behind JWT and SSO, so a new kind of user does not need new code paths."],
  ["Undo on the kanban board","Dragging a candidate moves them at once, with an 8 second undo. Recruiters work fast, and a slip should cost seconds, not a support ticket."],
  ["One backend, three devices","The candidate's phone and the panel's tablets read the same state, so a delay on the panel reaches the candidate before they have to ask."]
 ],
 api:[
  {n:"Pipeline stage",s:"Pydantic sketch",c:{Pydantic:'from pydantic import BaseModel\n\nclass PipelineStage(BaseModel):\n    name: str\n    order: int\n    allowed_in: list[str]   # who is allowed into this stage\n    assessed_on: list[str]  # what candidates are assessed on\n    deciders: list[str]     # who decides at this stage\n'}},
  {n:"Move candidate",s:"OpenAPI sketch",c:{OpenAPI:'paths:\n  /candidates/{id}/stage:\n    patch:\n      security: [{ bearerAuth: [] }]   # JWT or SSO\n      requestBody:\n        content:\n          application/json:\n            schema:\n              type: object\n              properties:\n                stage: { type: string }\n      responses:\n        "200": { description: Candidate moved }\n        "403": { description: Missing permission }\n'}}
 ]},
procurement:{
 views:[
  {t:"Request to payment",nodes:[
   N("Purchase request","Raised from the catalog","A requester builds the request from the product catalog and picks which vendors will quote."),
   "rule match",
   N("Rules engine","Nested AND/OR","Conditions on status, estimated value, category and department combine into nested AND/OR groups and add a levelled approval chain."),
   "approved",
   N("Vendor quotes","Portal or emailed PDF","Vendors price each line with GST in their portal. Emailed PDF quotes are parsed to pre-fill prices, then checked by the officer."),
   "award",
   N("GST purchase order","High-value hold","Above Rs 20,000 the award waits for the named high-value approver. The PO PDF carries both GSTINs."),
   "delivery",
   N("Receive and invoice","Per delivery","Each delivery is received against the PO and the vendor invoices that delivery."),
   "3-way match",
   N("Payment","PO + receipt + invoice","Finance accepts the invoice once PO, goods receipt and invoice agree, then releases payment.")]},
  {t:"Audit trail",nodes:[
   N("Any action","Sign-in, approval, quote, PO, payment","Each of these is written with actor, entity, IP and device."),
   "append",
   N("Hash-chained log","SHA-256","Each event is hashed together with the hash before it."),
   "re-validate",
   N("Audit view","Filter + CSV export","Admins filter the trail and export it. Editing a past event breaks the chain from that point.")]}
 ],
 why:[
  ["A rules engine, not hard-coded approvals","Approval routes change with the business. Nested AND/OR conditions are edited by an admin and summarised in plain language, so nobody has to read code to see what routes where."],
  ["A hold on high-value awards","Above Rs 20,000 only the named approver can release the PO. Other approvals are recorded but cannot release it on their own."],
  ["Parsed quotes are pre-filled, not trusted","The parser reads the ruled table from an emailed PDF and fills in prices and GST. The officer still checks and saves, because PDFs vary."],
  ["Hash-chained log, not a plain audit table","A normal table can be edited without a trace. Chaining each event to the one before it means a changed row breaks every hash after it, which re-validation shows."]
 ],
 api:[
  {n:"Approval rule",s:"Pydantic sketch",c:{Pydantic:'from typing import Literal, Union\nfrom pydantic import BaseModel\n\nclass Condition(BaseModel):\n    field: Literal["status", "estimated_value", "category", "department"]\n    op: str\n    value: str | float\n\nclass Group(BaseModel):\n    op: Literal["AND", "OR"]\n    items: list[Union[Condition, "Group"]]   # groups nest\n\nclass ApprovalRule(BaseModel):\n    priority: int\n    when: Group\n    chain: list[str]    # approval levels, in order\n'}},
  {n:"Audit event",s:"SQLAlchemy sketch",c:{SQLAlchemy:'class AuditEvent(Base):\n    __tablename__ = "audit_events"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    actor_id: Mapped[int]\n    entity: Mapped[str]\n    action: Mapped[str]\n    ip: Mapped[str]\n    device: Mapped[str]\n    prev_hash: Mapped[str]   # hash of the event before\n    hash: Mapped[str]        # SHA-256 over this event + prev_hash\n'}}
 ]},
"e-signature":{
 views:[
  {t:"Template to sealed PDF",nodes:[
   N("Template builder","PDF to fields","An uploaded offer letter becomes a template. The field suggester finds name, joining date and CTC in the PDF text and binds each box to a data key or signer role."),
   "generate",
   N("Approval","HR + company signatory","Nothing is sent until HR and the company signatory have both approved. Each approval is an event in the audit chain."),
   "send",
   N("Signing link","Time-limited, in order","The company signatory signs first. Later signers get their link by email when it is their turn."),
   "6-digit code",
   N("Email check","OTP","The signer proves they control the email address before a signature can be adopted."),
   "adopt",
   N("Signature","Typed or drawn","Name and initials are checked against the document. The typed name must match."),
   "seal",
   N("Sealed PDF","Certificate + evidence","The last signature seals the PDF and produces a certificate and evidence bundle.")]},
  {t:"Tamper evidence",nodes:[
   N("Event","Approval, send, sign","Every step of a request is an event."),
   "hash(event + prev)",
   N("Hash chain","SHA-256","Each event stores the hash of the one before it."),
   "nightly",
   N("Re-validation","Hashes + chain","Every SHA-256 hash and the chain are re-checked."),
   "failed check",
   N("Dashboard","Needs attention","Documents whose integrity re-check failed are flagged for attention.")]}
 ],
 why:[
  ["A hash chain, not a simple audit table","With a plain table, someone with database access can change a past row and nobody sees it. Here each event stores the hash of the one before, so editing any past step breaks the chain on re-validation."],
  ["Its own service","It started inside the procurement platform. Pulling it out as a standalone service means every internal app can use one signing flow instead of copying it."],
  ["Sign in order, verify by email code","The company signs first, then the employee. A 6-digit code proves who is signing, and the typed name must match the document."],
  ["Approval before sending","HR and the company signatory both approve the generated document first, so a wrong letter is caught before it reaches a signer."]
 ],
 api:[
  {n:"Audit event + verify",s:"SQLAlchemy sketch",c:{SQLAlchemy:'import hashlib, json\n\nclass SigningEvent(Base):\n    __tablename__ = "signing_events"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    request_id: Mapped[int]\n    kind: Mapped[str]        # approved, sent, signed, sealed ...\n    at: Mapped[datetime]\n    ip: Mapped[str]\n    device: Mapped[str]\n    prev_hash: Mapped[str]\n    hash: Mapped[str]\n\ndef digest(e):\n    body = json.dumps([e.kind, str(e.at), e.ip, e.device])\n    return hashlib.sha256((body + e.prev_hash).encode()).hexdigest()\n\ndef chain_ok(events):\n    prev = ""\n    for e in events:\n        if e.prev_hash != prev or e.hash != digest(e):\n            return False\n        prev = e.hash\n    return True\n'}},
  {n:"Signer verification",s:"OpenAPI sketch",c:{OpenAPI:'paths:\n  /sign/{token}/verify:\n    post:\n      summary: Check the 6-digit email code\n      requestBody:\n        content:\n          application/json:\n            schema:\n              type: object\n              required: [code]\n              properties:\n                code: { type: string, minLength: 6, maxLength: 6 }\n      responses:\n        "200": { description: Email verified, signing unlocked }\n        "400": { description: Wrong or expired code }\n'}}
 ]},
"ai-grader":{
 views:[
  {t:"One evaluation",nodes:[
   N("Hiring platform","API client","Uploads the recorded answer and the HR rubric."),
   "POST /v1/evaluations, bearer key",
   N("Grader API","FastAPI","Validates the request and answers 202 Accepted at once."),
   "202 Accepted",
   N("Background grading","Audio + Whisper","Audio is validated and split if over 24 MB, then transcribed in parallel with Groq Whisper."),
   "transcript",
   N("LLM grading","Strict JSON schema","The answer is graded against the rubric, with safeguards against transcripts that try to override it."),
   "model fails",
   N("Failover","Groq, Llama 3.3, Ollama","If a model fails, the next one takes over, ending with a self-hosted Ollama model."),
   "signed report",
   N("HMAC webhook","With retries","The report goes back to the portal signed with HMAC, and is retried if the portal fails.")]}
 ],
 why:[
  ["202 Accepted plus a webhook","Transcribing and grading takes a while. The portal gets 202 straight away and is called back with a signed report, so no request is held open."],
  ["A strict JSON schema for grades","The model's output is held to a schema, so the portal always receives a report in the same shape."],
  ["Model failover","If the primary model times out, the next one takes over: Groq, then Llama 3.3, then a self-hosted Ollama model."],
  ["Signed webhooks with retries","HMAC lets the portal check the report really came from the service. Retries cover the portal being down once."]
 ],
 api:[
  {n:"POST /v1/evaluations",s:"OpenAPI sketch",c:{OpenAPI:'paths:\n  /v1/evaluations:\n    post:\n      security: [{ bearerAuth: [] }]\n      requestBody:\n        content:\n          multipart/form-data:\n            schema:\n              type: object\n              properties:\n                audio:    { type: string, format: binary }\n                rubric:   { type: string }   # HR rubric\n                criteria: { type: string }   # optional\n      responses:\n        "202": { description: Accepted, grading in background }\n        "503": { description: No transcription or grading model available }\n'}},
  {n:"Report webhook",s:"Pydantic sketch",c:{Pydantic:'from pydantic import BaseModel\n\nclass Evaluation(BaseModel):\n    id: str\n    status: str            # pollable: queued, grading, done ...\n\n# The finished report is POSTed to the portal with an\n# HMAC signature over the body; the portal recomputes it\n# with the shared secret and compares.\n'}}
 ]},
"hrms-crm":{
 views:[
  {t:"Portal and services",nodes:[
   N("Laravel 9 + React portal","MySQL, 240+ models","The large design-services portal where the CRM and HRMS modules live."),
   "SSO + data sync",
   N("Hiring and procurement","Separate platforms","Sign-in and data are shared with the hiring and procurement platforms."),
   "agreement",
   N("Company eSign service","Signed webhook","Agreements go out through the company's own eSign service."),
   "status back",
   N("Account record","NDA, MSA status","Each agreement shows where it stands on the account.")]},
  {t:"AI case assistant",nodes:[
   N("Deal or lead","History","Calls, emails, meetings and notes on the account."),
   "summarise",
   N("OpenAI assistant","Case summary","Summarises a deal or lead from its history and extracts change requests from customer messages."),
   "playbook",
   N("Case","Suggested next move","The playbook suggests a resolution. A new lead escalates to management if nobody picks it up within 4 hours.")]}
 ],
 why:[
  ["Check payslip files before uploading","Files are matched to an employee by code from the file name first. Bad names are caught up front instead of failing halfway through a month's upload."],
  ["Ten at a time, pausable","Bulk uploads go ten at a time and can be paused and resumed. Problem files are kept apart with the reason and exported as CSV so HR fixes only those."],
  ["Never overwrite a payslip","A payslip is stored once and never overwritten, so what an employee sees matches what was uploaded."],
  ["Escalation clock on leads","A new lead goes to management if nobody picks it up within 4 hours, so enquiries do not sit unseen."]
 ],
 api:[
  {n:"Payslip upload result",s:"Pydantic sketch",c:{Pydantic:'from typing import Literal\nfrom pydantic import BaseModel\n\n# File names follow employeeCode_Month_Year\nclass PayslipResult(BaseModel):\n    file: str\n    status: Literal["uploaded", "refused"]\n    reason: str | None = None   # unknown code, bad pattern ...\n'}}
 ]}
};
var NOTE="Sketch: the shapes follow how each system behaves. Names are simplified for illustration and are not copied from the private code.";
function el(t,a,k){var e=document.createElement(t);if(a)for(var x in a){if(x==="text")e.textContent=a[x];else e.setAttribute(x,a[x]);}
 (k||[]).forEach(function(c){if(c)e.append(c)});return e}
function build(id){
 var d=D[id];if(!d)return null;
 var uid="xs-"+id;
 var tabs=[["arch","Architecture"],["why","Why I built it this way"],["api","API and schema"]];
 var root=el("div",{class:"xs reveal is-in"});
 var card=el("div",{class:"xs-card"});
 var tl=el("div",{class:"xs-tabs",role:"tablist","aria-label":"Under the hood"});
 card.append(el("div",{class:"xs-head"},[el("h3",{text:"Under the hood"}),tl]));
 var panels={};
 tabs.forEach(function(t,i){
  var b=el("button",{class:"xs-tab",type:"button",role:"tab",id:uid+"-t-"+t[0],"aria-controls":uid+"-p-"+t[0],"aria-selected":i?"false":"true",text:t[1]});
  b.addEventListener("click",function(){sel(t[0])});
  tl.append(b);
  var p=el("div",{class:"xs-panel",role:"tabpanel",id:uid+"-p-"+t[0],"aria-labelledby":uid+"-t-"+t[0]});
  if(i)p.hidden=true;panels[t[0]]=p;card.append(p);
 });
 function sel(k){tabs.forEach(function(t){var on=t[0]===k;panels[t[0]].hidden=!on;
  document.getElementById(uid+"-t-"+t[0]).setAttribute("aria-selected",on)})}
 /* architecture */
 (function(){
  var p=panels.arch,segs=el("div",{class:"xs-segs"}),host=el("div"),timer=null;
  function show(vi){
   if(timer){clearInterval(timer);timer=null}
   host.textContent="";
   var v=d.views[vi],ol=el("ol",{class:"xs-flow"}),det=el("div",{class:"xs-detail","aria-live":"polite"}),els=[],nodes=[];
   v.nodes.forEach(function(n,i){
    if(typeof n==="string"){var e=el("li",{class:"xs-edge","aria-hidden":"true"},[el("i",{text:"\u2192"}),el("span",{text:n})]);ol.append(e);els.push(e);return}
    var b=el("button",{class:"xs-node",type:"button"},[el("b",{text:n.b}),el("span",{text:n.s})]);
    var li=el("li",null,[b]);ol.append(li);els.push(b);nodes.push({b:b,n:n,i:els.length-1});
    b.addEventListener("click",function(){stop();focus(nodes.filter(function(x){return x.b===b})[0])});
   });
   function focus(x){els.forEach(function(e){e.classList.remove("on")});
    x.b.classList.add("on");var pe=els[x.i-1];if(pe&&pe.classList.contains("xs-edge"))pe.classList.add("on");
    det.textContent=x.n.b+": "+x.n.d}
   function stop(){if(timer){clearInterval(timer);timer=null}play.textContent="Follow a request"}
   var play=el("button",{class:"xs-btn",type:"button",text:"Follow a request"});
   play.addEventListener("click",function(){
    if(timer){stop();return}
    var k=0;play.textContent="Stop";focus(nodes[0]);
    timer=setInterval(function(){k++;if(k>=nodes.length){stop();return}focus(nodes[k])},1600)});
   host.append(ol,det,el("div",{class:"xs-actions"},[play]));
   det.textContent="Tap a box to see what it does, or follow a request through the system.";
  }
  if(d.views.length>1){d.views.forEach(function(v,i){var b=el("button",{class:"xs-seg",type:"button","aria-pressed":i?"false":"true",text:v.t});
   b.addEventListener("click",function(){[].forEach.call(segs.children,function(c){c.setAttribute("aria-pressed","false")});b.setAttribute("aria-pressed","true");show(i)});segs.append(b)});p.append(segs)}
  p.append(host);show(0);
 })();
 /* why */
 (function(){var g=el("div",{class:"xs-trade"});d.why.forEach(function(w){g.append(el("article",null,[el("h4",{text:w[0]}),el("p",{text:w[1]})]))});panels.why.append(g)})();
 /* api */
 (function(){
  var p=panels.api,wrap=el("div",{class:"xs-api"}),list=el("div",{class:"xs-list"}),right=el("div"),bar=el("div",{class:"xs-codebar"}),pre=el("pre",{class:"xs-code",tabindex:"0"});
  var cur=0,lang=null;
  function render(){
   var it=d.api[cur],ks=Object.keys(it.c);if(!lang||!it.c[lang])lang=ks[0];
   bar.textContent="";
   ks.forEach(function(k){var b=el("button",{class:"xs-seg",type:"button","aria-pressed":k===lang?"true":"false",text:k});b.addEventListener("click",function(){lang=k;render()});bar.append(b)});
   bar.append(el("span",{class:"sp"}));
   var cp=el("button",{class:"xs-btn",type:"button",text:"Copy"});
   cp.addEventListener("click",function(){var t=it.c[lang];(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){cp.textContent="Copied"},function(){cp.textContent="Select to copy"});setTimeout(function(){cp.textContent="Copy"},1500)});
   bar.append(cp);
   pre.textContent=it.c[lang];
   [].forEach.call(list.children,function(c,i){c.setAttribute("aria-pressed",i===cur?"true":"false")});
  }
  d.api.forEach(function(it,i){var b=el("button",{class:"xs-item",type:"button"},[document.createTextNode(it.n),el("small",{text:it.s})]);b.addEventListener("click",function(){cur=i;lang=null;render()});list.append(b)});
  right.append(bar,pre);wrap.append(list,right);p.append(wrap,el("p",{class:"xs-note",text:NOTE}));render();
 })();
 root.append(card);return root;
}
function init(){
 var done=0;Object.keys(D).forEach(function(id){
  var s=document.getElementById(id);if(!s||s.querySelector(".xs"))return;
  var w=s.querySelector(".wrap"),det=s.querySelector(".project-detail"),n=build(id);
  if(w&&n){if(det&&det.nextSibling)w.insertBefore(n,det.nextSibling);else w.append(n);done++}
 });return done;
}
var tries=0;(function go(){if(init()<Object.keys(D).length&&tries++<40)setTimeout(go,150)})();
})();
