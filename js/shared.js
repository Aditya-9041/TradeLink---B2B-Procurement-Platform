
function toast(message){
  let t=document.getElementById("toast");
  if(!t){t=document.createElement("div");t.id="toast";Object.assign(t.style,{position:"fixed",right:"20px",bottom:"20px",background:"#10233f",color:"#fff",padding:"12px 16px",borderRadius:"9px",zIndex:100});document.body.appendChild(t)}
  t.textContent=message;t.style.display="block";setTimeout(()=>t.style.display="none",2200);
}
function demoAction(message){toast(message)}
function setRole(value){localStorage.setItem("tradelink-role",value);toast("Demo role: "+value)}
function go(file){window.location.href=file}
