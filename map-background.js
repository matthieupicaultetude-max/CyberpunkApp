// Stores the user-selected reference as a Blob, rather than filling localStorage.
const database='fia-map-assets';
function openDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open(database,1);request.onupgradeneeded=()=>request.result.createObjectStore('images');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
export async function readBackground(){const db=await openDB();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('images');const request=tx.objectStore('images').get('night-city');request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error)})}finally{db.close()}}
export async function writeBackground(blob){const db=await openDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');if(blob)tx.objectStore('images').put(blob,'night-city');else tx.objectStore('images').delete('night-city');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
// Le type MIME peut manquer (certains sélecteurs Android) : c’est le décodage qui fait foi.
// Toutes les proportions sont acceptées ; la carte recadre sans déformer.
export async function validateBackground(file){
  if(file.size>20*1024*1024)throw Error('L’image doit peser moins de 20 Mo.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    try{await img.decode()}catch{throw Error('Ce fichier ne s’ouvre pas comme une image. Choisissez un PNG, JPG ou WebP.')}
    return file;
  }finally{URL.revokeObjectURL(url)}
}
