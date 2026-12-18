import React,{useRef,useState} from "react";
import {Result,useRecord} from "../utils/operations";

function Preview({id}){
 const state=useRecord("/trips/"+id+"/sharing"),[notice,setNotice]=useState(""),text=useRef(null);
 return <Result state={state}>{quote=><div className="sharing-preview">
   <p>Review this customer-facing message. It uses the saved {quote.amountLabel.toLowerCase()}; unsaved changes are not included.</p>
   <label>Quotation message<textarea ref={text} readOnly rows="12" value={quote.message}/></label>
   <div className="actions"><button className="button-link" onClick={async()=>{
     try{await navigator.clipboard.writeText(quote.message);setNotice("Quotation copied. Paste it into your preferred messaging app.")}
     catch{text.current.focus();text.current.select();setNotice("Automatic copy is unavailable. The message is selected; use your device's Copy command.")}
   }}>Copy quotation</button>
   <a href={quote.whatsappUrl} target="_blank" rel="noopener noreferrer">{quote.hasRecipient?"Open WhatsApp":"Open WhatsApp and choose recipient"}</a>
   <button onClick={()=>{setNotice("");state.reload()}}>Refresh preview</button></div>
   {!quote.hasRecipient&&<p>No valid international phone number is stored. Choose the recipient yourself in WhatsApp, or copy the message.</p>}
   <p>Opening WhatsApp does not send anything. Check the recipient and message, then send it yourself. If WhatsApp is unavailable, use Copy quotation.</p>
   <p role="status">{notice}</p>
 </div>}</Result>;
}
export default function QuotationShare({trip}){
 const [open,setOpen]=useState(false);
 if(trip.status==="cancelled")return null;
 return <section className="card"><h2>Share quotation</h2><p>Send the customer a clear fare and booking summary without your internal costs.</p>
 <button aria-expanded={open} onClick={()=>setOpen(!open)}>Preview sharing message</button>
 {open&&<Preview key={trip.version} id={trip._id}/>}
 </section>;
}
