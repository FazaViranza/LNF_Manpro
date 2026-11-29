import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminApi, imageUrl } from "../api/client";
import { Alert, Field, Loading, SubHeader } from "../components/ui";
import { CATEGORIES, MAX_IMAGE_MB } from "../constants";
import { fromInputValue, toInputValue } from "../utils/format";

const EMPTY = { label:"", category:"", deskripsi:"", gedung_ditemukan:"", detail_lokasi:"", tempat_ditemukan:"", waktu:toInputValue(), kontak_penemu:"" };
const BUILDINGS = ["Gedung A","Gedung B","Gedung C"];
const IMAGE_TYPES = ["image/jpeg","image/png","image/webp"];
export default function AdminForm() {
  const { id } = useParams(); const editing = Boolean(id); const nav = useNavigate();
  const [form,setForm] = useState(EMPTY); const [loading,setLoading] = useState(editing); const [error,setError] = useState(""); const [busy,setBusy] = useState(false);
  const [file,setFile] = useState(null); const [preview,setPreview] = useState(""); const [existingImage,setExistingImage] = useState("");
  useEffect(() => {
    if (!editing) return undefined; let off=false;
    adminApi.getFound(id).then(r => { if(off)return; const d=r.data; setForm({
      label:d.label||"", category:d.category||"", deskripsi:d.deskripsi||"", gedung_ditemukan:d.gedung_ditemukan||"",
      detail_lokasi:d.detail_lokasi||"", tempat_ditemukan:d.tempat_ditemukan||"", waktu:toInputValue(d.waktu_ditemukan), kontak_penemu:d.kontak_penemu||""
    }); setExistingImage(d.image_url||""); setLoading(false); }).catch(e=>{if(!off){setError(e.message);setLoading(false);}});
    return ()=>{off=true;};
  },[id,editing]);
  useEffect(()=>{if(!file){setPreview("");return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
  const set = k => e => setForm({...form,[k]:e.target.value});
  const options = form.category&&!CATEGORIES.includes(form.category)?[...CATEGORIES,form.category]:CATEGORIES;
  function onPickImage(e){
    const picked=e.target.files?.[0];e.target.value="";if(!picked)return;
    if(!IMAGE_TYPES.includes(picked.type)){setError("Foto harus berformat JPG, PNG, atau WEBP.");return;}
    if(picked.size>MAX_IMAGE_MB*1024*1024){setError(`Ukuran foto maksimal ${MAX_IMAGE_MB} MB.`);return;}
    setError("");setFile(picked);
  }
  async function onSubmit(e){
    e.preventDefault();setError("");
    if(!form.label.trim()||!form.category||!form.gedung_ditemukan||!form.detail_lokasi.trim()){setError("Nama barang, kategori, gedung, dan detail lokasi wajib diisi.");return;}
    if(!editing&&!file){setError("Foto barang wajib diunggah saat menambahkan barang baru.");return;}
    const tempat_ditemukan=`${form.gedung_ditemukan} — ${form.detail_lokasi.trim()}`;
    const body={label:form.label.trim(),category:form.category,deskripsi:form.deskripsi.trim()||null,gedung_ditemukan:form.gedung_ditemukan,detail_lokasi:form.detail_lokasi.trim(),tempat_ditemukan,waktu_ditemukan:fromInputValue(form.waktu),kontak_penemu:form.kontak_penemu.trim()||null};
    setBusy(true);try{if(editing)await adminApi.updateFound(id,body,file);else await adminApi.createFound(body,file);nav("/admin",{replace:true});}catch(err){setError(err.message);}finally{setBusy(false);}
  }
  const shownImage=preview||(existingImage?imageUrl(existingImage):"");
  return <><SubHeader title={editing?"Edit Barang":"Tambah Barang"} to="/admin"/>{loading?<Loading rows={3}/>:<form className="stack" onSubmit={onSubmit} noValidate>
    <Field label={editing?"Ganti foto barang (opsional)":"Foto barang (wajib)"} id="image" hint={`JPG, PNG, atau WEBP · Maksimal ${MAX_IMAGE_MB} MB`}>
      <label className="dropzone" htmlFor="image" style={{cursor:"pointer"}}>{shownImage?<img src={shownImage} alt="Pratinjau foto barang" style={{maxHeight:280,objectFit:"contain"}}/>:<span className="muted">Klik untuk memilih foto barang</span>}<input id="image" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickImage}/></label>
    </Field>
    <Field label="Nama barang (wajib)" id="label"><input id="label" value={form.label} maxLength={100} onChange={set("label")}/></Field>
    <Field label="Kategori (wajib)" id="kategori"><select id="kategori" value={form.category} onChange={set("category")}><option value="">Pilih kategori</option>{options.map(c=><option key={c} value={c}>{c}</option>)}</select></Field>
    <Field label="Deskripsi" id="deskripsi"><textarea id="deskripsi" value={form.deskripsi} onChange={set("deskripsi")}/></Field>
    <Field label="Gedung tempat ditemukan" id="gedung"><select id="gedung" value={form.gedung_ditemukan} onChange={set("gedung_ditemukan")}><option value="">Pilih gedung</option>{BUILDINGS.map(g=><option key={g} value={g}>{g}</option>)}</select></Field>
    <Field label="Detail lokasi di gedung" id="detail"><input id="detail" value={form.detail_lokasi} maxLength={255} onChange={set("detail_lokasi")} placeholder="Contoh: Lantai 2 dekat ruang dosen"/></Field>
    <Field label="Waktu ditemukan" id="waktu"><input id="waktu" type="datetime-local" value={form.waktu} onChange={set("waktu")}/></Field>
    <Field label="Kontak penemu" id="kontak"><input id="kontak" value={form.kontak_penemu} maxLength={100} onChange={set("kontak_penemu")} placeholder="No. WhatsApp atau nama"/></Field>
    <Alert>{error}</Alert><button type="submit" className="btn btn-primary" disabled={busy}>{busy?"Menyimpan…":"Simpan ke Katalog"}</button><button type="button" className="btn btn-secondary" onClick={()=>nav("/admin")} disabled={busy}>Batal</button>
  </form>}</>;
}
