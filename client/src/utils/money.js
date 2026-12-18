export const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
export function hundred(value){
 if(!/^\d+(\.\d{1,2})?$/.test(value))throw Error("Enter a non-negative amount with at most two decimals.");
 const [whole,frac=""]=value.split(".");
 return Number(whole)*100+Number(frac.padEnd(2,"0"));
}
