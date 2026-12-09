const { test,before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const base = process.env.LESSONS_API_URL || 'http://127.0.0.1:8080';
let token;
before(async () => {
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',{
    method:'POST',headers:{ 'content-type':'application/json' },body:JSON.stringify({ email:'0000000000002@example.com',password:'LocalDemo123!',returnSecureToken:true }),signal:AbortSignal.timeout(10000),
  });
  assert.equal(response.status,200,'dummy Firebase emulator sign in');
  token = (await response.json()).idToken;
});
async function api(route,body,method='POST') {
  return fetch(`${base}${route}`,{ method,headers:{ 'content-type':'application/json',authorization:`Bearer ${token}` },...(body === undefined ? {} : { body:JSON.stringify(body) }),signal:AbortSignal.timeout(45000) });
}
class ShinyClient {
  constructor(link,inputs,outputs) {
    this.link=link;this.values={};this.errors={};this.messages=[];this.rpc=new Map();this.tag=1;this.closed=false;
    this.socket=new WebSocket(`${link.replace(/^http/,'ws')}websocket/`);
    this.socket.addEventListener('open',()=>{
      const data={ ...inputs,'.clientdata_pixelratio':1,'.clientdata_url_protocol':'http:','.clientdata_url_hostname':'127.0.0.1','.clientdata_url_port':'8080','.clientdata_url_pathname':new URL(link).pathname,'.clientdata_url_search':'','.clientdata_url_hash_initial':'' };
      for(const output of outputs) Object.assign(data,{ [`.clientdata_output_${output}_hidden`]:false,[`.clientdata_output_${output}_width`]:600,[`.clientdata_output_${output}_height`]:400 });
      this.send('init',data);
    });
    this.socket.addEventListener('message',({ data })=>{
      let message;try { message=JSON.parse(String(data)); }catch{return;}
      this.messages.push(message);
      Object.assign(this.values,message.values || {});
      Object.assign(this.errors,message.errors || {});
      if(message.response) {
        const pending=this.rpc.get(message.response.tag);
        if(pending){this.rpc.delete(message.response.tag);if(message.response.error)pending.reject(new Error(JSON.stringify(message.response.error)));else pending.resolve(message.response.value);}
      }
    });
    this.socket.addEventListener('close',()=>{this.closed=true;});
    this.socket.addEventListener('error',()=>{this.closed=true;});
  }
  send(method,data) { this.socket.send(JSON.stringify({ method,data })); }
  update(data) { this.send('update',data); }
  async wait(predicate,label,timeout=15000) {
    const started=Date.now();
    while(Date.now()-started<timeout) {
      if(predicate(this.values,this.messages))return;
      if(this.closed)throw new Error(`${label}: Shiny connection closed; errors=${JSON.stringify(this.errors)}`);
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    const values=Object.fromEntries(Object.entries(this.values).map(([key,value])=>[key,value?.src ? '<plot>' : value]));
    throw new Error(`${label}: timeout; values=${JSON.stringify(values).slice(0,3000)}; errors=${JSON.stringify(this.errors)}`);
  }
  async output(name,pattern) {
    await this.wait(values=>pattern.test(typeof values[name] === 'string' ? values[name] : JSON.stringify(values[name])),`${name} matches ${pattern}`);
    return this.values[name];
  }
  async plot(name) {
    await this.wait(values=>Boolean(values[name]?.src),`${name} renders PNG`);
    const src=this.values[name].src;
    const response=await fetch(src.startsWith('data:') ? src : new URL(src,this.link),{ signal:AbortSignal.timeout(10000) });
    assert.equal(response.status,200);
    const bytes=Buffer.from(await response.arrayBuffer());
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',`${name} actual PNG bytes`);
    return bytes;
  }
  request(method,args) {
    const tag=this.tag++;
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{this.rpc.delete(tag);reject(new Error(`Shiny RPC ${method} timeout`));},10000);
      this.rpc.set(tag,{ resolve:value=>{clearTimeout(timeout);resolve(value);},reject:error=>{clearTimeout(timeout);reject(error);} });
      this.socket.send(JSON.stringify({ method,args,tag }));
    });
  }
  async uploadCsv(csv) {
    const file={ name:'dummy-anova.csv',size:Buffer.byteLength(csv),type:'text/csv' };
    const upload=await this.request('uploadInit',[[file]]);
    assert.ok(upload.jobId);assert.ok(upload.uploadUrl);
    const endpoint=new URL(upload.uploadUrl,this.link);
    // Shiny reports an absolute /session path; retain the API runtime prefix.
    if(!endpoint.pathname.startsWith(new URL(this.link).pathname))endpoint.pathname=new URL(this.link).pathname+endpoint.pathname.replace(/^\//,'');
    const response=await fetch(endpoint,{ method:'POST',headers:{ 'content-type':'application/octet-stream' },body:Buffer.from(csv),signal:AbortSignal.timeout(10000) });
    assert.equal(response.status,200,'CSV upload travels through runtime HTTP proxy');
    await this.request('uploadEnd',[upload.jobId,'file1']);
  }
  close(){this.socket.close();}
}
async function lesson(chapter,inputs,outputs,exercise) {
  const code=await fs.readFile(path.join(__dirname,'..','data','code',`codeSample${chapter}.R`),'utf8');
  const response=await api('/api/compiler/newshiny-web',{ code });
  assert.equal(response.status,200,await response.clone().text());
  const job=await response.json();let client;
  try {
    client=new ShinyClient(job.link,inputs,outputs);
    await client.wait((_,messages)=>messages.some(message=>message.config?.sessionId),'Shiny session configuration');
    await exercise(client);
  }finally{
    client?.close();
    const removed=await api(`/api/compiler/sessions/${job.sessionId}`,undefined,'DELETE');
    assert.equal(removed.status,200,'session cleaned after lesson');
  }
}
test('BAB1: BMI values react to edited data and random-data sample size',{ timeout:60000 },()=>lesson(1,{ dataset:'Contoh Data Tinggi dan Berat',weights:'60,80',heights:'2,2',n_samples:100,'calculate:shiny.action':0 },['summary','calculations','plot'],async client=>{
  await client.output('calculations',/17\.5/);await client.plot('plot');
  client.update({ weights:'80,100' });await client.output('calculations',/22\.5/);
  client.update({ dataset:'Data Acak',n_samples:20 });await client.output('summary',/Value/);await client.output('calculations',/Tidak ada perhitungan/);await client.plot('plot');
}));
test('BAB2: load data, descriptive result, histogram and t-test',{ timeout:60000 },()=>lesson(2,{ manual_data:'1,2,3,4,5',analysis:'Statistik Deskriptif',mu:0,'load_data:shiny.action':0,'analyze:shiny.action':0 },['output_text','output_plot'],async client=>{
  client.update({ 'load_data:shiny.action':1 });
  await client.wait((_,messages)=>messages.some(message=>JSON.stringify(message).includes('Data berhasil dimuat')),'manual data loaded');
  client.update({ 'analyze:shiny.action':1 });await client.output('output_text',/Mean/);await client.output('output_text',/3/);
  client.update({ analysis:'Histogram','analyze:shiny.action':2 });await client.plot('output_plot');
  client.update({ analysis:'Uji Hipotesis','analyze:shiny.action':3 });await client.output('output_text',/One Sample t-test/);await client.output('output_text',/4\.2426/);
}));
test('BAB3: switch dataset, histogram, boxplot, summary and stem output',{ timeout:60000 },()=>lesson(3,{ dataset:'moore',plotType:'Histogram',showSummary:true },['mainPlot','summaryOutput','stemOutput'],async client=>{
  await client.output('summaryOutput',/18\.00/);await client.plot('mainPlot');
  client.update({ dataset:'southern',plotType:'Boxplot' });await client.output('summaryOutput',/52\.00/);await client.plot('mainPlot');
  client.update({ plotType:'Stem-and-Leaf' });await client.output('stemOutput',/decimal point|stem|[0-9]\s*\|/i);
}));
test('BAB4: data changes update mean/median and requested spread statistics',{ timeout:60000 },()=>lesson(4,{ data_input:'1,2,3,4,5',stats_options:['mean','median'],'process:shiny.action':0 },['results','data_plot'],async client=>{
  client.update({ 'process:shiny.action':1 });await client.output('results',/Mean/);await client.output('results',/3\.00/);await client.plot('data_plot');
  client.update({ data_input:'10 20 30',stats_options:['mean','var','sd'],'process:shiny.action':2 });await client.output('results',/100\.00/);await client.output('results',/20\.00/);
}));
test('BAB5: sample spaces, probability, permutation/combination and conditional probability',{ timeout:60000 },()=>lesson(5,{ topic:'Ruang Sampel dan Kejadian',experiment:'Dadu',sampleSpace:'1,2,3,4,5,6',event:'1,3,5',totalOutcome:6,eventOutcome:3,calculationType:'Permutasi',n:5,r:3,intersectionAB:0.2,probA:0.5,'calculate:shiny.action':0 },['outputResult','sampleSpaceDisplay','eventDisplay'],async client=>{
  client.update({ 'calculate:shiny.action':1 });await client.output('outputResult',/n\(S\)\): 6/);await client.output('eventDisplay',/1, 3, 5/);
  client.update({ topic:'Peluang Dasar','calculate:shiny.action':2 });await client.output('outputResult',/0\.5/);
  client.update({ topic:'Permutasi dan Kombinasi','calculate:shiny.action':3 });await client.output('outputResult',/Permutasi: 60/);
  client.update({ calculationType:'Kombinasi','calculate:shiny.action':4 });await client.output('outputResult',/Kombinasi: 10/);
  client.update({ topic:'Peluang Bersyarat','calculate:shiny.action':5 });await client.output('outputResult',/0\.4/);
}));
test('BAB6: binomial, Poisson and normal probabilities with PNG plots',{ timeout:60000 },()=>lesson(6,{ distribution:'Binomial',size_binom:10,prob_binom:0.5,x_binom:5,lambda_pois:5,x_pois:5,mean_norm:0,sd_norm:1,x_norm:[-1,1] },['binom_plot','binom_output','pois_plot','pois_output','norm_plot','norm_output'],async client=>{
  await client.output('binom_output',/0\.2461/);await client.plot('binom_plot');
  client.update({ prob_binom:0.2,x_binom:2 });await client.output('binom_output',/0\.302/);
  client.update({ distribution:'Poisson' });await client.output('pois_output',/0\.1755/);await client.plot('pois_plot');
  client.update({ distribution:'Normal' });await client.output('norm_output',/0\.6827/);await client.plot('norm_plot');
}));
test('BAB7: blank sigma uses t confidence interval; supplied sigma switches to normal',{ timeout:60000 },()=>lesson(7,{ data:'1,2,3,4,5',confidence:95,sigma:null,'calculate:shiny.action':0 },['ci_output','distribution_plot'],async client=>{
  client.update({ 'calculate:shiny.action':1 });await client.output('ci_output',/Distribusi t/);await client.output('ci_output',/1\.04, 4\.96/);await client.plot('distribution_plot');
  client.update({ sigma:2,'calculate:shiny.action':2 });await client.output('ci_output',/Distribusi Normal/);await client.output('ci_output',/1\.25, 4\.75/);await client.plot('distribution_plot');
}));
test('BAB8: one-sample, independent and paired hypothesis tests',{ timeout:60000 },()=>lesson(8,{ test_type:'Uji-z Satu Sampel',mu:0,sample_data:'1,2,3,4,5',alpha:0.05,sample_data_1:'1,2,3,4,5',sample_data_2:'2,3,4,5,6',alpha_two:0.05,equal_var:true,paired_before:'1,2,3,4,5',paired_after:'2,4,4,7,7',alpha_paired:0.05,'run_test:shiny.action':0 },['test_result'],async client=>{
  client.update({ 'run_test:shiny.action':1 });await client.output('test_result',/Z-hitung: 4\.243/);
  client.update({ test_type:'Uji-t Satu Sampel','run_test:shiny.action':2 });await client.output('test_result',/T-hitung: 4\.243/);
  client.update({ test_type:'Uji Dua Sampel','run_test:shiny.action':3 });await client.output('test_result',/T-hitung: -1/);
  client.update({ test_type:'Uji Berpasangan','run_test:shiny.action':4 });await client.output('test_result',/T-hitung: -4\.811/);
}));
test('BAB9: generated manual table updates correlation, regression and scatter PNG',{ timeout:60000 },()=>lesson(9,{ n_rows:5,'generate_table:shiny.action':0,'run_analysis:shiny.action':0,x_var:'',y_var:'',z_var:'',add_regression:true },['manual_input','data_table','scatter_plot','correlation_output','regression_output'],async client=>{
  client.update({ 'generate_table:shiny.action':1 });await client.output('manual_input',/X1/);
  const cells={ x_var:'X',y_var:'Y',z_var:'', 'run_analysis:shiny.action':1 };
  for(let i=1;i<=5;i++)Object.assign(cells,{ [`X${i}`]:i,[`Y${i}`]:2*i+1,[`Z${i}`]:i*i });
  client.update(cells);await client.output('correlation_output',/\(X dan Y\): 1/);await client.output('regression_output',/X\s+2(?:\.000)?/);await client.plot('scatter_plot');
  client.update({ Y5:8 });await client.output('correlation_output',/0\.9191/);await client.plot('scatter_plot');
}));
test('BAB10: actual CSV upload, factor selection, ANOVA result/table and residual PNG',{ timeout:60000 },()=>lesson(10,{ file1:null,response_var:'',factor_var:'','run_anova:shiny.action':0 },['columns','data_table','anova_summary','anova_table','boxplot','residual_plot'],async client=>{
  await client.uploadCsv('group,value\nA,1\nA,2\nA,3\nB,4\nB,5\nB,6\nC,7\nC,8\nC,9\n');
  await client.output('columns',/response_var/);await client.output('data_table',/group/);
  client.update({ response_var:'value',factor_var:'group','run_anova:shiny.action':1 });
  await client.output('anova_summary',/27/);await client.output('anova_summary',/0\.001/);await client.output('anova_table',/54\.00/);await client.plot('boxplot');await client.plot('residual_plot');
}));
