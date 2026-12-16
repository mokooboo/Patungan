# Patungan

Bagi tagihan makan bareng per pesanan, bukan rata. Pajak dan layanan ikut terbagi sesuai porsi masing-masing.

Dibuat oleh Mokobo. HTML, CSS, dan JavaScript biasa. Tanpa framework dan tanpa proses build.

## Cara pakai

1. Tambah nama orang yang ikut.
2. Tambah pesanan: isi nama, jumlah, dan harga satuan. Atur dengan tombol + dan − berapa porsi yang diambil tiap orang.
3. Isi persen layanan dan pajak sesuai nota.
4. Salin ringkasannya atau kirim langsung ke WhatsApp.

Data tersimpan di `localStorage` browser, tidak dikirim ke mana pun.

## Logo

Taruh logo di `logo/Mokobo.png`. Logo tampil di pojok kanan atas bersama teks "Mokobo". Kalau filenya belum ada, hanya teksnya yang tampil.

## Menjalankan

Buka `index.html` di browser, atau jalankan server lokal:

```
python3 -m http.server 8000
```

Untuk GitHub Pages: Settings, Pages, Deploy from a branch, pilih `main` dan folder `/ (root)`.

## Cara menghitung

- Total pesanan = jumlah × harga satuan, dibagi sesuai porsi tiap orang. Contoh: bakso 3 porsi @ Rp15.000, Dina ambil 2 dan Budi 1, maka Dina Rp30.000 dan Budi Rp15.000 sebelum pajak dan layanan.
- Satu porsi yang dimakan bersama (misalnya sepiring gorengan): beri tiap orang bagian yang sama.
- Layanan dihitung dari subtotal, pajak dihitung dari subtotal ditambah layanan.
- Total tiap orang dibulatkan ke rupiah. Selisih pembulatan dibagikan ke pecahan terbesar, sehingga jumlah semua orang sama dengan total tagihan.
- Pesanan yang porsinya 0 untuk semua orang ditandai di struk sebagai belum ada yang menanggung.

## Struktur

```
index.html
css/style.css
js/app.js
logo/            taruh Mokobo.png di sini
```

Font Familjen Grotesk dimuat dari Google Fonts. Hapus dua baris `preconnect` dan satu `link` font di `index.html` kalau ingin sepenuhnya offline, tampilan akan memakai font sistem.

## Lisensi

MIT
