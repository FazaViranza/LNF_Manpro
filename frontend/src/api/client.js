import { getToken, clearToken } from "../auth";
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
export const imageUrl = (value) => value ? (value.startsWith("http") ? value : BASE + value) : "";
export class ApiError extends Error { constructor(message, status, data) { super(message); this.status=status; this.data=data; } }
function messageFor(status,data) { if(status===429)return "Terlalu banyak permintaan scan. Tunggu 1 menit."; return (data&&(data.message||data.error)) || (status===404?"Data tidak ditemukan.":status>=500?"Terjadi kesalahan di server.":"Terjadi kesalahan."); }
async function request(path,{method="GET",body,form,token,params}={}) {
 const url=new URL(BASE+path); if(params) Object.entries(params).forEach(([k,v])=>{if(v)url.searchParams.set(k,v);});
 const headers={}; let payload;
 if(form) payload=form; else if(body){headers["Content-Type"]="application/json";payload=JSON.stringify(body);}
 if(token)headers.Authorization=`Bearer ${token}`;
 let res; try{res=await fetch(url,{method,headers,body:payload});}catch{throw new ApiError("Tidak bisa terhubung ke server.",0);}
 let data=null;try{data=await res.json();}catch{}
 if(!res.ok)throw new ApiError(messageFor(res.status,data),res.status,data);return data;
}
const toMultipart = (fields,file) => {
 const form = new FormData();
 Object.entries(fields).forEach(([key,value])=>{if(value!==undefined&&value!==null)form.append(key,value);});
 if(file)form.append("image",file);
 return form;
};
export const api={
 listFounds:(params)=>request("/api/founds",{params}),
 getFound:(id)=>request(`/api/founds/${id}`),
 createFound:(fields,file)=>request("/api/founds",{method:"POST",form:toMultipart(fields,file)}),
 classify:(file)=>{const form=new FormData();form.append("image",file);return request("/api/founds/classify",{method:"POST",form});}
};
async function adminRequest(path,opts={}){try{return await request(`/api/admin${path}`,{...opts,token:getToken()});}catch(e){if(e.status===401||e.status===403){clearToken();window.location.assign("/admin/login?expired=1");}throw e;}}
export const adminApi={
 login:(nama_admin,password)=>request("/api/admin/auth/login",{method:"POST",body:{nama_admin,password}}),
 listFounds:()=>adminRequest("/founds"),
 getFound:(id)=>adminRequest(`/founds/${id}`),
 createFound:(body,file)=>adminRequest("/founds",{method:"POST",form:toMultipart(body,file)}),
 updateFound:(id,body,file)=>adminRequest(`/founds/${id}`,{method:"PUT",form:toMultipart(body,file)}),
 approveFound:(id)=>adminRequest(`/founds/${id}/approve`,{method:"PATCH"}),
 rejectFound:(id)=>adminRequest(`/founds/${id}/reject`,{method:"PATCH"}),
 deleteFound:(id)=>adminRequest(`/founds/${id}`,{method:"DELETE"})
};
