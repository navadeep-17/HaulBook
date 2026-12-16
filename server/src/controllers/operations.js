export function action(handler,status=200,list=false) {
  return async(req,res)=>{
    const result=await handler(req);
    res.status(status).json(list?result:{data:result});
  };
}
