const dictionary=[
 ["SQL","SQL","T-SQL"],["Python"],["JavaScript","JavaScript","JS"],["TypeScript","TypeScript","TS"],["React","React","ReactJS"],["Node.js","Node.js","NodeJS"],["Java"],["C++"],["C#"],["Go","Golang","Go programming"],["Power BI","Power BI","PowerBI"],["Excel"],["Tableau"],["PostgreSQL","Postgres","PostgreSQL"],["MySQL"],["AWS","AWS","Amazon Web Services"],["Azure"],["Docker"],["Kubernetes","Kubernetes","K8s"],["Terraform"],["Linux"],["Spark","Spark","PySpark"],["Kafka"],["Spring"],["Salesforce"],["Figma"],["Project management"],["Data analysis"],["Customer service"],["Leadership"],["Communication"],["Financial modeling","financial modelling","financial modeling"],["Accounting"],["Recruiting"],["Product management"]
];
export function detectedSkills(text:string){
 const normalized=" "+text.toLowerCase().replace(/[^a-z0-9+#.]+/g," ").replace(/\.(?=\s|$)/g,"")+" ";
 return dictionary.filter(([name,...aliases])=>(aliases.length?aliases:[name]).some(a=>normalized.includes(" "+a.toLowerCase()+" "))).map(row=>row[0]);
}
export function fitFor(required:string[],owned:Set<string>){
 const matched=required.filter(s=>owned.has(s));return {matched,missing:required.filter(s=>!owned.has(s)),score:required.length?Math.round(100*matched.length/required.length):null};
}
