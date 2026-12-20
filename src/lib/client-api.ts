export async function post<T=Record<string,unknown>>(path:string,body:unknown={}):Promise<T>{
  const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok)throw new Error(data.error||"Request failed.");
  return data as T;
}
