const skills = ["SQL","Python","JavaScript","TypeScript","React","Excel","AWS","Java","Power BI","Tableau","PostgreSQL","Docker","leadership","communication","project management","customer service","data analysis"];
export function requirements(description:string,body:string){
  const lines=body.split(/\r?\n/).filter(Boolean);
  return description.split(/[\n.!?;]+/).filter(s=>s.trim()).flatMap(sentence=>{
    const has=(line:string,term:string)=>new RegExp("\\b"+term+"\\b","i").test(line);
    const terms=skills.filter(term=>has(sentence,term));
    return (terms.length?terms:[sentence.trim()]).map(term=>({term,priority:/preferred|bonus|nice to have/i.test(sentence)?"Preferred":/required|must|essential/i.test(sentence)?"Required":"Mentioned", evidence:lines.find(line=>has(line,terms.length?term:term.replace(/[^a-z0-9 ]/gi,"")))??""}));
  }).slice(0,40);
}
export function writingSuggestions(body:string){
  return body.split("\n").flatMap((before,index)=>{
    const after=before.replace(/responsible for managing/i,"Managed").replace(/responsible for developing/i,"Developed").replace(/responsible for building/i,"Built").replace(/in order to/gi,"to").replace(/worked on the development of/i,"Developed");
    return before!==after?[{before,after,index}]:[];
  });
}
