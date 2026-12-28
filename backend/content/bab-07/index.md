# Pendugaan Selang Kepercayaan

## Capaian Pembelajaran

- Mahasiswa mengenai jenis pendugaan (titik dan selang)
- Mahasiswa memahami pendugaan titik dari mean dan proporsi populasi
- Mahasiswa memahami pendugaan keragaman populasi
- Mahasiswa memahami pendugaan selang untuk proporsi

## 7.1 Selang Kepercayaan

Distribusi yang terkait dengan populasi sering diketahui kecuali untuk satu atau lebih parameter. Masalah estimasi memiliki hubungan yang erat dengan cara terbaik untuk menduga nilai parameter, bagaimana memberikan ukuran kepercayaan pada estimasi tersebut. Dengan kata lain, berapa nilai kepastian dalam perkiraan itu. Hal yang paling menjadi perhatian yaitu: rata-rata, varian, dan proporsi.

### Notasi 1

Menjelaskan parameter. Statistik yang berfungsi untuk memperkirakan θ ditunjukkan dengan kapital Θ dan merupakan variabel acak. Nilai spesifik dari variabel acak tersebut ditunjukkan oleh θ. Estimator adalah cara untuk memperoleh nilai estimasi titik berdasarkan pengamatan. ![image](img/gambar-01.png)

### Notasi 2

- Rata-rata populasi dilambangkan dengan µ
- Variansi populasi dilambangkan dengan σ²
- Proporsi populasi dilambangkan dengan π
- Definisi : Suatu statistik  dikatakan sebagai estimator tak bias dari suatu parameter ![image](img/gambar-02.png) jika ![image](img/gambar-03.png)

### Definisi Estimator Tak Bias

Suatu statistik Θ dikatakan sebagai estimator tak bias dari suatu parameter θ jika:

E(Θ) = θ

Estimator dengan varians terkecil di antara semua estimator tak bias disebut sebagai estimator θ yang paling efisien.

## 7.2 Estimator Titik pada Varian

Kadang-kadang kita memiliki penaksir lebih dari titik untuk parameter yang sama. Untuk membuat pilihan, dibutuhkan batasan tertentu. Salah satunya nilai estimator harus tidak boleh bias.  Nilai penaksir lainnya harus memiliki varians yang lebih kecil. Di antara semua penaksir tak bias, penaksir dengan varian terkecil disebut penaksir paling efisien. Sebagai contoh, untuk sampel ukuran 3, baik ![image](img/gambar-04.png) dan ![image](img/gambar-05.png) Θˆ =X1+2X2+3X36 tidak bias. Tapi ![image](img/gambar-06.png) lebih efisien jika, ![image](img/gambar-07.png)

## 7.3 Estimasi Selang/Interval

Selain penaksir titik untuk parameter, akan dijelaskan pula penaksiran interval yang memberikan beberapa ukuran ketidakpastian.

Untuk membuat perkiraan interval, kita perlu menemukan dua variabel acak ![image](img/gambar-08.png) sehingga:

![image](img/gambar-09.png)

Dengan tujuan parameter dimuat dalam interval. Interval yang dihitung dari sampel ![image](img/gambar-10.png) disebut 100(1 - α)% selang kepercayaan. selang kepercayaan. Titik akhir interval disebut batas kepercayaan. Secara umum, interval yang baik adalah interval kepercayaan yang pendek dengan tingkat kepercayaan yang tinggi.

## 7.4 Mengestimasi Nilai Rata-rata pada Populasi Tunggal dengan σ Diketahui

Distribusi pengambilan sampel   berpusat pada μ, dan di sebagian besar aplikasi varians lebih kecil daripada estimator μ lainnya. Dengan demikian, sampel rata-rata   akan digunakan sebagai estimasi titik untuk rata-rata populasi μ. Ditulis   sehingga sampel yang besar akan menghasilkan nilai   yang berasal dari sampel distribusi dengan varian yang kecil. Oleh karena itu,   kemungkinan merupakan perkiraan yang sangat akurat dari μ ketika n besar. Mari kita pertimbangkan estimasi interval μ. Jika sampel kami dipilih dari populasi normal atau, jika gagal, jika n cukup besar, kita dapat menetapkan interval kepercayaan untuk μ dengan mempertimbangkan distribusi sampel   . Menurut Teorema Limit Pusat, kita dapat mengharapkan distribusi sampling dari kira-kira terdistribusi normal dengan rata-rata μ dan standard deviation   . Menulis zα/2 untuk nilai z di atas yang kita temukan luas α/2 di bawah kurva normal, kita dapat melihat dari Gambar  berikut:

![image](img/gambar-11.png)

dimana

![image](img/gambar-12.png)

sehingga, 

![image](img/gambar-13.png)

![image](img/gambar-14.png)

*Gambar 7.1 ![image](img/gambar-15.png)*

Mengalikan setiap suku dalam pertidaksamaan dengan   dan kemudian mengurangkan    dari setiap suku dan mengalikannya dengan −1 (membalikkan rasa pertidaksamaan), kita memperoleh:

![image](img/gambar-16.png)

#### Contoh:
Jumlah lemak mentega dalam pound yang dihasilkan oleh seekor sapi selama periode produksi susu 305 hari berdistribusi normal dengan rata-rata µ dan standar deviasi 89,75. Hitunglah selang kepercayaan 95% untuk rata-rata µ berdasarkan sampel acak ukuran 20 ketika rata-rata sampel adalah 507,5.
Diketahui, ![image](img/gambar-17.png), α = 0,05. Karena ![image](img/gambar-18.png) z0,025 = 1,96. Selang kepercayaan menjadi:

![image](img/gambar-19.png)

Dapat dilihat bahwa ukuran sampel terlalu besar. Jika tingkat kepercayaan diturunkan menjadi 90%, dan margin of error meningkat menjadi e = 45, berapa ukuran sampel yang diperlukan?

![image](img/gambar-20.png)

## 7.5 Mengestimasi Nilai Rata-rata pada Populasi Tunggal dengan σ Tidak Diketahui

Jika varian dari populasi normal tidak diketahui, kita dapat membuat selang kepercayaan berdasarkan distribusi variabel acak

![image](img/gambar-21.png)

yang merupakan Student t dengan n−1 derajat kebebasan. Dalam hal ini, kita memiliki probabilitas (1 − α), rata-rata µ akan dimasukkan dalam interval ![image](img/gambar-22.png) sehingga menjadi persamaan berikut:

![image](img/gambar-23.png)

#### Contoh:
Jumlah lemak mentega dalam pound yang dihasilkan oleh seekor sapi selama periode produksi susu 305 hari berdistribusi normal dengan rata-rata µ. Berdasarkan sampel acak berukuran 20, rata-rata sampel adalah 507,5. dan standar deviasi sampel adalah 89,75. Buatlah kepercayaan 95% untuk rata-rata µ.

Diketahui, ![image](img/gambar-24.png), ![image](img/gambar-25.png), α = 0,05. Karena ![image](img/gambar-26.png) dengan derajat bebas n-1. 
1. Selang kepercayaan menjadi:

![image](img/gambar-27.png)

Dapat dilihat bahwa intervalnya lebih lebar ketika varians tidak diketahui. Hal ini disebabkan pada ![image](img/gambar-28.png) sebagai kesalahan standar dan ![image](img/gambar-29.png) sebagai perkiraan kesalahan standar.

## 7.6 Estimasi Perbedaan antara Dua Rata-rata

Misalkan satu lahan peternakan memiliki dua program pemberian pakan yang berbeda untuk penggemukan sapi potong. Peneliti tertarik untuk melihat apakah ada perbedaan yang signifikan di antara mereka. Misalkan kita memiliki dua populasi normal dengan rata-rata µ1, µ2 dan varian  berturut-turut. Dihitung  selang kepercayaan untuk selisih µ1 −µ2. Beberapa kasus muncul dengan sendirinya yang dapat kita tabulasikan sebagai berikut. 

Misalkan ![image](img/gambar-30.png) mewakili rata-rata sampel dari dua populasi berdasarkan sampel ![image](img/gambar-31.png) secara berurutan.

### Tabel Varians dan Selang Kepercayaan

Tabel menunjukkan berbagai skenario perhitungan selang kepercayaan berdasarkan kondisi varians.

## 7.7 Penggunaan R untuk Selang Kepercayaan

### 7.7.1 Jika σ Diketahui

Contoh penggunaan R dengan package `confintr` untuk menghitung selang kepercayaan ketika standar deviasi diketahui.

### 7.7.2 Jika σ Tidak Diketahui

Contoh serupa menggunakan distribusi t.

## 7.8 Latihan

### Latihan 1: Kandungan Karbon Monoksida

Perhitungan selang kepercayaan 90% dan 98% untuk kandungan karbon monoksida dalam rokok.

### Latihan 2: Konsumsi Susu per Rumah Tangga

Perhitungan selang kepercayaan 90% dan 99% untuk konsumsi susu.

## Daftar Pustaka

1. Franklin, C. A., Klingenberg, B., & Agresti, A. (2017). *Statistics: The Art and Science of Learning from Data, Global Edition*.
2. Weiss, N. A. (2016). *Introductory Statistics*. Pearson.
