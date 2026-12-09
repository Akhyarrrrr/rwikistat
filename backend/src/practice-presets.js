const {fail}=require('./validation');
const numbers=(name,label,help='Pisahkan angka dengan koma, spasi, atau baris baru.')=>({name,label,type:'numbers',help});
const number=(name,label,min,max,step=1)=>({name,label,type:'number',min,max,step});
const select=(name,label,options)=>({name,label,type:'select',options:options.map(([value,label])=>({value,label}))});
const presets=[
  {kind:'vector',title:'Objek dan vektor R',description:'Ubah isi vektor dan amati nilai, tipe, serta pengaruh nilai hilang.',fields:[numbers('values','Isi vektor'),select('includeMissing','Tambahkan nilai hilang (NA)',[['no','Tanpa NA'],['yes','Tambahkan satu NA']])],defaultInputs:{values:[2,4,6,8],includeMissing:'no'}},
  {kind:'sampling',title:'Populasi dan sampel',description:'Ambil sampel tanpa pengembalian dan bandingkan ringkasannya dengan populasi.',fields:[numbers('values','Data populasi'),number('sampleSize','Ukuran sampel',2,5000),number('seed','Nomor pengacakan',1,100000)],defaultInputs:{values:[120,125,130,135,140,145,150,155],sampleSize:4,seed:42}},
  {kind:'data-types',title:'Numerik atau kategori',description:'Bandingkan angka sebagai ukuran numerik dan sebagai kode kategori. Makna skala tetap ditentukan konteks datanya.',fields:[numbers('values','Nilai atau kode kategori'),select('mode','Representasi dalam R',[['numeric','Numerik'],['factor','Faktor (kategori)']])],defaultInputs:{values:[1,2,1,3,2,1],mode:'factor'}},
  {kind:'frequency',title:'Frekuensi dan distribusi',description:'Bandingkan tabel frekuensi interval, histogram, dan boxplot dari data yang sama.',fields:[numbers('values','Data numerik'),number('bins','Perkiraan banyak interval',2,30)],defaultInputs:{values:[2,3,3,4,4,4,5,6,7,9,10,12],bins:5}},
  {kind:'descriptive',title:'Statistika deskriptif',description:'Amati pusat, penyebaran, dan pencilan pada data yang sama.',fields:[numbers('values','Data numerik')],defaultInputs:{values:[4,6,6,8,26]}},
  {kind:'events',title:'Ruang sampel dadu',description:'Susun hasil dadu yang adil dan hitung peluang jumlah mata dadu mencapai batas tertentu.',fields:[number('dice','Banyak dadu',1,3),number('threshold','Jumlah mata dadu minimal',1,18)],defaultInputs:{dice:2,threshold:8}},
  {kind:'conditional',title:'Peluang bersyarat',description:'Masukkan banyak anggota dua kejadian dan irisannya, lalu bandingkan peluang biasa dengan peluang bersyarat.',fields:[number('total','Banyak anggota ruang sampel',1,100000),number('inA','Anggota kejadian A',0,100000),number('inB','Anggota kejadian B',1,100000),number('both','Anggota irisan A dan B',0,100000)],defaultInputs:{total:40,inA:12,inB:18,both:8}},
  {kind:'binomial',title:'Distribusi binomial',description:'Ubah banyak percobaan dan peluang sukses. Model mengasumsikan percobaan independen dengan peluang sukses tetap.',fields:[number('trials','Banyak percobaan (n)',1,200),number('probability','Peluang sukses (p)',0,1,0.01),number('at','Banyak sukses yang ditinjau (k)',0,200)],defaultInputs:{trials:10,probability:0.5,at:5}},
  {kind:'normal',title:'Distribusi normal',description:'Ubah mean, simpangan baku, dan batas untuk melihat skor z serta peluang kumulatif.',fields:[number('mean','Mean populasi',-100000,100000,0.1),number('sd','Simpangan baku populasi',0.01,100000,0.01),number('threshold','Batas nilai x',-100000,100000,0.1)],defaultInputs:{mean:50,sd:10,threshold:60}},
  {kind:'interval',title:'Estimasi dan selang kepercayaan',description:'Gunakan selang t untuk mean. Tinjau independensi pengamatan, bentuk distribusi, dan pencilan sebelum menafsirkan hasil.',fields:[numbers('values','Data sampel'),number('confidence','Tingkat kepercayaan',0.8,0.999,0.001)],defaultInputs:{values:[8,9,10,11,12],confidence:0.95}},
  {kind:'one-sample',title:'Uji t satu sampel',description:'Tentukan nilai acuan dan arah hipotesis sebelum menjalankan uji. Baca p-value bersama estimasi dan selang kepercayaan.',fields:[numbers('values','Data sampel'),number('reference','Mean pada H0',-100000,100000,0.1),number('alpha','Taraf signifikansi',0.001,0.2,0.001),select('alternative','Hipotesis alternatif',[['two.sided','Berbeda (dua arah)'],['greater','Lebih besar'],['less','Lebih kecil']])],defaultInputs:{values:[11,12,10,13,14],reference:10,alpha:0.05,alternative:'two.sided'}},
  {kind:'paired',title:'Uji t berpasangan',description:'Masukkan pengukuran dari unit yang sama dalam urutan pasangan yang benar. Analisis memakai selisih sesudah − sebelum.',fields:[numbers('before','Pengukuran sebelum'),numbers('after','Pengukuran sesudah'),number('confidence','Tingkat kepercayaan',0.8,0.999,0.001)],defaultInputs:{before:[60,65,70,72,75],after:[62,68,71,76,78],confidence:0.95}},
  {kind:'regression',title:'Korelasi dan regresi linear',description:'Baca diagram pencar, koefisien, dan residual. Hubungan statistik tidak dengan sendirinya membuktikan sebab akibat.',fields:[numbers('x','Nilai x'),numbers('y','Nilai y')],defaultInputs:{x:[1,2,3,4,5],y:[2,5,5,8,9]}},
  {kind:'anova',title:'ANOVA dan pemeriksaan model',description:'Bandingkan tiga kelompok independen. Tinjau rancangan, residual, dan kesetaraan ragam; uji omnibus tidak menentukan semua pasangan berbeda.',fields:[numbers('groupA','Data kelompok A'),numbers('groupB','Data kelompok B'),numbers('groupC','Data kelompok C')],defaultInputs:{groupA:[4,5,6],groupB:[7,8,9],groupC:[10,11,12]}},
];

function normalizeInputs(kind,inputs){
  const preset=presets.find(p=>p.kind===kind);
  if(!preset)throw fail(400,'Jenis praktik tidak didukung.');
  if(!inputs||typeof inputs!=='object'||Array.isArray(inputs))throw fail(400,'Parameter praktik harus diisi.');
  const values={};
  for(const field of preset.fields){
    const value=inputs[field.name];
    if(field.type==='numbers'){
      if(!Array.isArray(value)||value.length<2||value.length>5000||!value.every(v=>typeof v==='number'&&Number.isFinite(v)))throw fail(400,`${field.label}: isi 2–5.000 angka yang valid.`);
      values[field.name]=value.slice();
    }else if(field.type==='number'){
      if(typeof value!=='number'||!Number.isFinite(value)||value<field.min||value>field.max||(field.step===1&&!Number.isInteger(value)))throw fail(400,`${field.label} harus ${field.min} sampai ${field.max}${field.step===1?' dan berupa bilangan bulat':''}.`);
      values[field.name]=value;
    }else{
      if(!field.options.some(option=>option.value===value))throw fail(400,`${field.label}: pilihan tidak tersedia.`);
      values[field.name]=value;
    }
  }
  if(kind==='sampling'&&values.sampleSize>values.values.length)throw fail(400,'Ukuran sampel tidak boleh melebihi banyak data populasi.');
  if(kind==='conditional'&&(values.inA>values.total||values.inB>values.total||values.both>Math.min(values.inA,values.inB)||values.both<Math.max(0,values.inA+values.inB-values.total)))throw fail(400,'Banyak anggota dan irisan tidak konsisten dengan ruang sampel.');
  if(kind==='binomial'&&values.at>values.trials)throw fail(400,'Banyak sukses tidak boleh melebihi banyak percobaan.');
  if(['interval','one-sample'].includes(kind)&&(values.values.length<3||new Set(values.values).size<2))throw fail(400,'Gunakan sedikitnya tiga pengamatan dengan variasi nilai.');
  if(kind==='paired'&&(values.before.length!==values.after.length||values.before.length<3||new Set(values.before.map((v,i)=>values.after[i]-v)).size<2))throw fail(400,'Gunakan minimal tiga pasangan dengan panjang sama dan selisih yang bervariasi.');
  if(kind==='regression'&&(values.x.length!==values.y.length||values.x.length<3||new Set(values.x).size<2||new Set(values.y).size<2))throw fail(400,'Gunakan minimal tiga pasangan x/y dengan panjang sama dan nilai yang bervariasi.');
  if(kind==='anova'&&['groupA','groupB','groupC'].some(key=>values[key].length<3||values[key].length>1000))throw fail(400,'Setiap kelompok memerlukan 3–1.000 pengamatan.');
  const numericCharacters=Object.values(values).filter(Array.isArray).reduce((sum,list)=>sum+list.join(', ').length,0);
  if(numericCharacters>90000)throw fail(400,'Representasi data terlalu panjang untuk satu eksekusi. Kurangi jumlah angka atau panjang presisinya.');
  return values;
}
const vec=values=>`c(${values.join(', ')})`;
function practiceCode(kind,input){
  const v=normalizeInputs(kind,input);
  switch(kind){
    case 'vector':return `nilai <- ${vec(v.values)}${v.includeMissing==='yes'?'\nnilai <- c(nilai, NA_real_)':''}
data.frame(Posisi=seq_along(nilai), Nilai=nilai, Hilang=is.na(nilai))
data.frame(Ukuran=c("Panjang", "Nilai hilang", "Mean tanpa NA"), Nilai=c(length(nilai), sum(is.na(nilai)), mean(nilai, na.rm=TRUE)))
cat("Tipe objek:", typeof(nilai), "\\nMean bawaan:", mean(nilai), "\\n")
plot(nilai, type="b", col="#00726b", xlab="Posisi", ylab="Nilai", main="Vektor numerik")`;
    case 'sampling':return `populasi <- ${vec(v.values)}
set.seed(${v.seed})
sampel <- sample(populasi, ${v.sampleSize}, replace=FALSE)
data.frame(Urutan=seq_along(sampel), Sampel=sampel)
data.frame(Ukuran=c("Banyak populasi", "Banyak sampel", "Mean populasi", "Mean sampel", "Estimasi galat baku mean"), Nilai=c(length(populasi), length(sampel), mean(populasi), mean(sampel), sd(sampel)/sqrt(length(sampel))*sqrt(1-length(sampel)/length(populasi))))
boxplot(list(Populasi=populasi, Sampel=sampel), col=c("#b8ddd0","#72b6a1"), ylab="Nilai", main="Populasi dan sampel")`;
    case 'data-types':return `nilai <- ${vec(v.values)}
data <- ${v.mode==='factor'?'factor(nilai)':'nilai'}
cat("Kelas:", class(data), "\\nTipe penyimpanan:", typeof(data), "\\n")
data.frame(Nilai=as.character(data), Kelas=rep(class(data)[1], length(data)))
frekuensi <- table(data)
data.frame(Kategori=names(frekuensi), Frekuensi=as.numeric(frekuensi))
barplot(frekuensi, col="#b8ddd0", xlab="Nilai atau kategori", ylab="Frekuensi", main="Frekuensi data")`;
    case 'frequency':return `nilai <- ${vec(v.values)}
h <- hist(nilai, breaks=${v.bins}, plot=FALSE)
data.frame(Batas_bawah=head(h$breaks,-1), Batas_atas=tail(h$breaks,-1), Frekuensi=h$counts, Relatif=h$counts/length(nilai))
plot(h, col="#b8ddd0", border="white", xlab="Nilai", ylab="Frekuensi", main="Histogram")
boxplot(nilai, horizontal=TRUE, col="#b8ddd0", xlab="Nilai", main="Boxplot data yang sama")`;
    case 'descriptive':return `nilai <- ${vec(v.values)}
ringkasan <- data.frame(Ukuran=c("Jumlah data","Rata-rata","Median","Minimum","Maksimum","Rentang","Varians sampel","Simpangan baku sampel"), Nilai=c(length(nilai),mean(nilai),median(nilai),min(nilai),max(nilai),diff(range(nilai)),var(nilai),sd(nilai)))
ringkasan
hist(nilai, main="Distribusi data", xlab="Nilai", ylab="Frekuensi", col="#b8ddd0", border="white")
abline(v=mean(nilai), col="#087f63", lwd=2)
boxplot(nilai, horizontal=TRUE, main="Sebaran dan pencilan", xlab="Nilai", col="#b8ddd0")`;
    case 'events':return `ruang <- expand.grid(rep(list(1:6), ${v.dice}))
jumlah <- rowSums(ruang)
kejadian <- jumlah >= ${v.threshold}
data.frame(Ukuran=c("Hasil yang mungkin","Hasil dalam kejadian","Peluang kejadian"), Nilai=c(length(jumlah),sum(kejadian),mean(kejadian)))
f <- table(jumlah)
data.frame(Jumlah=as.numeric(names(f)), Frekuensi=as.numeric(f), Peluang=as.numeric(f)/length(jumlah))
barplot(f/length(jumlah), col=ifelse(as.numeric(names(f))>=${v.threshold},"#00726b","#b8ddd0"), xlab="Jumlah mata dadu", ylab="Peluang", main="Ruang sampel dadu adil")`;
    case 'conditional':return `peluang <- c(A=${v.inA}/${v.total}, B=${v.inB}/${v.total}, Irisan=${v.both}/${v.total}, A_dengan_B=${v.both}/${v.inB})
data.frame(Kejadian=c("P(A)","P(B)","P(A dan B)","P(A | B)"), Peluang=as.numeric(peluang))
barplot(peluang, ylim=c(0,1), col="#b8ddd0", ylab="Peluang", main="Peluang dan kondisi")`;
    case 'binomial':return `n <- ${v.trials}; p <- ${v.probability}; k <- ${v.at}
x <- 0:n
data.frame(Ukuran=c("P(X = k)","P(X <= k)","Mean","Varians"), Nilai=c(dbinom(k,n,p),pbinom(k,n,p),n*p,n*p*(1-p)))
data.frame(Sukses=x, Peluang=dbinom(x,n,p))
plot(x, dbinom(x,n,p), type="h", lwd=3, col="#00726b", xlab="Banyak sukses", ylab="Peluang", main="Distribusi binomial")
points(k, dbinom(k,n,p), pch=19, col="#b05c2e")`;
    case 'normal':return `mu <- ${v.mean}; sigma <- ${v.sd}; batas <- ${v.threshold}
z <- (batas-mu)/sigma
data.frame(Ukuran=c("Skor z","P(X <= batas)","P(X > batas)"), Nilai=c(z,pnorm(batas,mu,sigma),pnorm(batas,mu,sigma,lower.tail=FALSE)))
x <- seq(mu-4*sigma,mu+4*sigma,length.out=401)
plot(x,dnorm(x,mu,sigma),type="l",lwd=2,col="#00726b",xlab="Nilai",ylab="Densitas",main="Distribusi normal")
area <- x[x<=batas]
if(length(area)>1) polygon(c(min(area),area,max(area)),c(0,dnorm(area,mu,sigma),0),col="#b8ddd0",border=NA)
abline(v=batas,col="#b05c2e",lty=2)`;
    case 'interval':return `nilai <- ${vec(v.values)}
uji <- t.test(nilai, conf.level=${v.confidence})
data.frame(Ukuran=c("Banyak data","Mean","Galat baku","Batas bawah","Batas atas","Tingkat kepercayaan"), Nilai=c(length(nilai),mean(nilai),sd(nilai)/sqrt(length(nilai)),uji$conf.int[1],uji$conf.int[2],${v.confidence}))
stripchart(nilai,method="stack",pch=19,col="#00726b",main="Data dan selang mean",xlab="Nilai")
arrows(uji$conf.int[1],1.15,uji$conf.int[2],1.15,angle=90,code=3,length=.06,col="#b05c2e")
points(mean(nilai),1.15,pch=18,col="#b05c2e")`;
    case 'one-sample':return `nilai <- ${vec(v.values)}
uji <- t.test(nilai,mu=${v.reference},alternative=${JSON.stringify(v.alternative)},conf.level=${1-v.alpha})
data.frame(Ukuran=c("Mean sampel","Mean H0","Statistik t","Derajat bebas","P-value","Alpha","Batas bawah","Batas atas"), Nilai=c(mean(nilai),${v.reference},unname(uji$statistic),unname(uji$parameter),uji$p.value,${v.alpha},uji$conf.int[1],uji$conf.int[2]))
cat(if(uji$p.value<${v.alpha}) "Data kurang sesuai dengan H0 pada alpha yang dipilih.\\n" else "Bukti belum cukup untuk menolak H0 pada alpha yang dipilih.\\n")
boxplot(nilai,horizontal=TRUE,col="#b8ddd0",main="Sampel dan mean acuan",xlab="Nilai")
abline(v=${v.reference},col="#b05c2e",lty=2)`;
    case 'paired':return `sebelum <- ${vec(v.before)}; sesudah <- ${vec(v.after)}
selisih <- sesudah-sebelum
uji <- t.test(sesudah,sebelum,paired=TRUE,conf.level=${v.confidence})
data.frame(Pasangan=seq_along(selisih),Sebelum=sebelum,Sesudah=sesudah,Selisih=selisih)
data.frame(Ukuran=c("Mean selisih","Statistik t","P-value","Batas bawah","Batas atas"),Nilai=c(mean(selisih),unname(uji$statistic),uji$p.value,uji$conf.int[1],uji$conf.int[2]))
matplot(cbind(sebelum,sesudah),type="b",lty=1,pch=c(1,19),col=c("#727a78","#00726b"),xlab="Pasangan",ylab="Nilai",main="Pengamatan berpasangan")
legend("topleft",legend=c("Sebelum","Sesudah"),col=c("#727a78","#00726b"),lty=1,pch=c(1,19))`;
    case 'regression':return `x <- ${vec(v.x)}; y <- ${vec(v.y)}
model <- lm(y~x)
data.frame(Ukuran=c("Korelasi Pearson","Intercept","Slope","R kuadrat"),Nilai=c(cor(x,y),unname(coef(model)[1]),unname(coef(model)[2]),summary(model)$r.squared))
data.frame(X=x,Y=y,Prediksi=fitted(model),Residual=residuals(model))
plot(x,y,pch=19,col="#00726b",xlab="x",ylab="y",main="Diagram pencar dan model linear")
abline(model,col="#b05c2e",lwd=2)
plot(fitted(model),residuals(model),pch=19,col="#00726b",xlab="Fitted",ylab="Residual",main="Periksa pola residual")
abline(h=0,lty=2)`;
    case 'anova':return `a <- ${vec(v.groupA)}; b <- ${vec(v.groupB)}; c_data <- ${vec(v.groupC)}
nilai <- c(a,b,c_data)
kelompok <- factor(rep(c("A","B","C"),c(length(a),length(b),length(c_data))))
model <- aov(nilai~kelompok)
data.frame(Kelompok=c("A","B","C"),Mean=c(mean(a),mean(b),mean(c_data)),SD=c(sd(a),sd(b),sd(c_data)))
anova <- summary(model)[[1]]
data.frame(Sumber=rownames(anova),anova,check.names=FALSE)
pasangan <- TukeyHSD(model)$kelompok
data.frame(Pasangan=rownames(pasangan),pasangan,check.names=FALSE)
boxplot(nilai~kelompok,col="#b8ddd0",xlab="Kelompok",ylab="Nilai",main="Perbandingan kelompok")
plot(fitted(model),residuals(model),pch=19,col="#00726b",xlab="Fitted",ylab="Residual",main="Pola residual ANOVA")
abline(h=0,lty=2)
qqnorm(residuals(model),pch=19,col="#00726b",main="Q-Q plot residual"); qqline(residuals(model))`;
  }
}
function enrichPractice(practice){
  if(!practice)return null;
  const preset=presets.find(p=>p.kind===practice.kind);
  if(!preset)return null;
  return {...preset,...practice,fields:preset.fields,starterCode:practice.starterCode||practiceCode(practice.kind,practice.defaultInputs)};
}
function publicPresets(){return presets.map(p=>enrichPractice(p));}
module.exports={presets,normalizeInputs,practiceCode,enrichPractice,publicPresets};
