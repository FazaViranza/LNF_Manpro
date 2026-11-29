import { useEffect,useState } from "react";
import { Link,useParams } from "react-router-dom";
import { api,imageUrl } from "../api/client";
import { Alert,Loading,SubHeader } from "../components/ui";
import { formatDate } from "../utils/format";
export default function ItemDetail(){
 const {id}=useParams();const [state,setState]=useState({loading:true,item:null,error:"",notFound:false});
 useEffect(()=>{let off=false;setState({loading:true,item:null,error:"",notFound:false});api.getFound(id).then(r=>{if(!off)setState({loading:false,item:r.data,error:"",notFound:false});}).catch(e=>{if(!off)setState({loading:false,item:null,error:e.message,notFound:e.status===404});});return()=>{off=true;};},[id]);
 const {loading,item,error,notFound}=state;
 return <><SubHeader title="Detail Barang" to="/katalog"/>{loading&&<Loading rows={2}/ >}{notFound&&<div className="card center stack"><p className="item-title">Barang tidak ditemukan</p><Link to="/katalog" className="btn btn-secondary">Kembali ke katalog</Link></div>}{!notFound&&<Alert>{error}</Alert>}{item&&<><h1>{item.label}</h1><p className="muted">{item.category}</p>{item.image_url&&<img className="detail-image" src={imageUrl(item.image_url)} alt={item.label}/>}<div className="card stack" style={{gap:8}}><div className="info-row"><span className="muted">Gedung</span><span>{item.gedung_ditemukan||"-"}</span></div><div className="info-row"><span className="muted">Detail lokasi</span><span>{item.detail_lokasi||item.tempat_ditemukan||"-"}</span></div><div className="info-row"><span className="muted">Waktu ditemukan</span><span>{formatDate(item.waktu_ditemukan)}</span></div>{item.deskripsi&&<p>{item.deskripsi}</p>}</div><div className="callout"><p className="muted">Lokasi barang ditemukan</p><p className="item-title">{item.gedung_ditemukan||item.tempat_ditemukan}</p><p className="muted">{item.detail_lokasi||"Lihat detail lokasi di atas."}</p></div><Link to="/ruang-penitipan" className="btn btn-secondary">Lihat informasi ruang penitipan</Link></>}</>;
}
