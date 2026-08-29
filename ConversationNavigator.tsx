import React, {
  useState,
  useEffect,
  useRef
} from "react";

import "./ConversationNavigator.css";


interface Message {

  id:string;

  role:"user"|"assistant";

  content:string;

}


interface Props {

 messages:Message[];

 scrollToMessage:(id:string)=>void;

 activeId?:string;

}


export default function ConversationNavigator(
{
 messages,
 scrollToMessage,
 activeId
}:Props
){


const [open,setOpen]=useState(false);

const [hover,setHover]=useState<string|null>(null);


const timer=useRef<any>();


function enter(){

 clearTimeout(timer.current);

 setOpen(true);

}


function leave(){

 timer.current=setTimeout(()=>{

   setOpen(false);

 },500);

}



return (

<div

className="navigator-wrapper"

onMouseEnter={enter}

onMouseLeave={leave}

>


{/* 默认小条 */}

<div className="navigator-bar">


{
messages.map((m)=>(

<div

key={m.id}

className={

"node "+

(activeId===m.id?"active":"")

}

 />

))

}


</div>



{/* 展开面板 */}

{

open &&

<div className="navigator-panel">


{

messages.map((m)=>(


<div

key={m.id}

className={

"message-item "+

(activeId===m.id?"selected":"")

}

onClick={()=>{

scrollToMessage(m.id)

}}


onMouseEnter={()=>setHover(m.id)}

onMouseLeave={()=>setHover(null)}

>


<div className="role">

{

m.role==="user"

?"用户"

:"AI"

}

</div>


<div className="preview">


{

m.content.length>60

?

m.content.slice(0,60)+"..."

:

m.content

}


</div>



{

hover===m.id &&

<div className="tooltip">

{m.content}

</div>

}


</div>


))

}


</div>


}


</div>


)


}
