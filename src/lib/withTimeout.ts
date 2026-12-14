export function withTimeout<T>(task:Promise<T>,milliseconds:number,message:string):Promise<T> {
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error(message)),milliseconds);
  task.then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});
 });
}
