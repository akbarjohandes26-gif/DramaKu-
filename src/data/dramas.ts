import { Drama } from '../types/drama';

export const DRAMA_DATA: Drama[] = [
  {
    id: 'drama-1',
    title: 'Pewaris Rahasia Sang Milyarder',
    originalTitle: 'The Hidden Billionaire Heir',
    tagline: 'Tiga tahun dihina sebagai menantu miskin, kini saatnya identitas aslinya terungkap!',
    synopsis: 'Arga menyembunyikan identitasnya sebagai pewaris tunggal Grup Halim untuk menguji ketulusan cinta istrinya, Sheila. Namun setelah 3 tahun dihina mertua dan saudara tirinya, pesta perayaan ulang tahun konglomerat menjadi panggung pembalasan dendam paling spektakuler.',
    category: 'short_vertical',
    genres: ['Balas Dendam', 'CEO & Pewaris', 'Romantis'],
    posterUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=1200&auto=format&fit=crop&q=80',
    rating: 9.8,
    views: '14.2M',
    totalEpisodes: 12,
    status: 'Tamat',
    releaseYear: 2024,
    country: 'Indonesia / Asia',
    matchScore: 99,
    isTrending: true,
    isTop10: 1,
    cast: [
      { name: 'Reza Rahardian Pratama', role: 'Arga Halim (Pewaris Rahasia)', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80' },
      { name: 'Clarissa Angelica', role: 'Sheila (Istri Arga)', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80' },
      { name: 'David Gunawan', role: 'Kevin (CEO Pesaing)', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd1-e1',
        episodeNumber: 1,
        title: 'Penghinaan di Meja Makan Mertua',
        duration: '02:15',
        durationSec: 135,
        thumbnail: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Ibu mertua menyiramkan sup dingin ke hadapan Arga sambil menuntut surat cerai. Tanpa mereka tahu, asisten pribadi konglomerat terbesar sudah menanti di depan lobi.',
        danmaku: [
          { id: 'dm1', timeSec: 5, text: 'Mertuanya minta ditampol beneran dehh 😭', color: '#ff4d4f' },
          { id: 'dm2', timeSec: 12, text: 'Tunggu pas kartu black card nya keluar wkwk', color: '#ffd666' },
          { id: 'dm3', timeSec: 25, text: 'Sheila lu nyesel seumur hidup asli', color: '#69c0ff' },
          { id: 'dm4', timeSec: 40, text: 'SOUNDTRACK NYA TEGANG PARAH!! 🔥', color: '#b37feb' }
        ],
        choices: {
          id: 'c1-1',
          prompt: 'Ibu mertua melempar kertas cerai ke wajah Arga. Apa yang harus Arga lakukan?',
          options: [
            {
              label: 'Tanda tangani dengan senyuman dingin',
              description: 'Lepaskan masa lalu dan panggil iring-iringan 20 mobil mewah Rolls-Royce!',
              outcomeSummary: 'Arga tersenyum tipis dan membubuhkan tanda tangan. Tiba-tiba sirine pengawal Grup Halim menggelegar!'
            },
            {
              label: 'Robek kertas cerai di depan keluarga',
              description: 'Beri mereka peringatan terakhir sebelum hari kehancuran bisnis mereka.',
              outcomeSummary: 'Arga menatap dingin mertuanya sambil merobek surat cerai jadi serpihan. "Kalian yang akan memohon pada saya besok!"'
            }
          ]
        }
      },
      {
        id: 'd1-e2',
        episodeNumber: 2,
        title: 'Panggilan dari Bank Swiss',
        duration: '01:50',
        durationSec: 110,
        thumbnail: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Masa penyamaran 3 tahun berakhir tepat jam 12 malam. Manajer Bank Dunia tiba-tiba berlutut di depan kedai kopi tempat Arga bekerja.',
        danmaku: [
          { id: 'dm5', timeSec: 8, text: 'GILA MERINDING BANGET PAS DIREKTURNYA SUJUD', color: '#52c41a' },
          { id: 'dm6', timeSec: 19, text: 'Mampus tuh si Kevin yang sombong!', color: '#ff7a45' },
          { id: 'dm7', timeSec: 32, text: 'Aura boss mode aktif 😎👑', color: '#ffd666' }
        ]
      },
      {
        id: 'd1-e3',
        episodeNumber: 3,
        title: 'Beli Seluruh Mall dalam 5 Menit',
        duration: '02:05',
        durationSec: 125,
        thumbnail: 'https://images.unsplash.com/photo-1567446537708-ac4aa75c9c28?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        isVip: true,
        costCoins: 20,
        synopsis: 'Sheila dan Kevin hendak mengusir Arga dari toko gaun mewah. Arga langsung menelepon pemilik pusat perbelanjaan dan membelinya seketika.',
        danmaku: [
          { id: 'dm8', timeSec: 10, text: 'WKWKWK Langsung dipecat semua satpamnya', color: '#ff4d4f' },
          { id: 'dm9', timeSec: 28, text: 'Auto borong seluruh toko tanpa nawar', color: '#13c2c2' }
        ]
      },
      {
        id: 'd1-e4',
        episodeNumber: 4,
        title: 'Undangan Jamuan Emas Terlarang',
        duration: '02:30',
        durationSec: 150,
        thumbnail: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
        isVip: true,
        costCoins: 20,
        synopsis: 'Keluarga mertua mati-matian mencari tiket jamuan emas tuan muda Halim, tidak sadar kartu tamu VIP nomor 1 ada di saku jaket lusuh Arga.',
        danmaku: [
          { id: 'dm10', timeSec: 15, text: 'Gak sabar lihat episode 5 pas buka topeng!!', color: '#ffd666' }
        ]
      }
    ],
    reviews: [
      {
        id: 'rev-1',
        userName: 'Siti Rahmawati',
        userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        date: '2 jam lalu',
        comment: 'Alurnya cepet banget tanpa basa-basi! Episode 1 ke 2 langsung bikin darah tinggi tapi puas pas si bos sujud di depan Arga. Wajib nonton!',
        likes: 342
      },
      {
        id: 'rev-2',
        userName: 'Budi Santoso',
        userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        date: 'Kemarin',
        comment: 'Plot balas dendam terbaik tahun ini. Sound effectnya pas banget waktu adegan tegang!',
        likes: 189
      }
    ]
  },
  {
    id: 'drama-2',
    title: 'Pernikahan Kontrak dengan Tuan Muda Dingin',
    originalTitle: 'Contract with the Frost Prince',
    tagline: 'Perjanjian 100 hari demi melunasi hutang keluarga, namun hati tak bisa dikontrak.',
    synopsis: 'Eun-seo harus menyetujui pernikahan sandiwara dengan Kang Tae-mu, CEO berhati dingin penerus Taeyang Group yang trauma akan cinta. Hubungan yang awalnya murni klausul hukum mulai mencair saat musuh keluarga mereka mengincar nyawa Eun-seo.',
    category: 'kdrama',
    genres: ['Romantis', 'Pernikahan Kontrak', 'CEO & Pewaris'],
    posterUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&auto=format&fit=crop&q=80',
    rating: 9.6,
    views: '11.8M',
    totalEpisodes: 16,
    status: 'On-going',
    releaseYear: 2024,
    country: 'Korea Selatan',
    matchScore: 97,
    isTrending: true,
    isTop10: 2,
    cast: [
      { name: 'Park Min-hyuk', role: 'Kang Tae-mu (CEO Taeyang)', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80' },
      { name: 'Han Ji-soo', role: 'Shin Eun-seo (Pianis Muda)', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd2-e1',
        episodeNumber: 1,
        title: 'Malam Hujan di Gangnam',
        duration: '02:40',
        durationSec: 160,
        thumbnail: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Shin Eun-seo menandatangani kontrak 3 halaman di bawah tatapan dingin Kang Tae-mu. Aturan nomor satu: dilarang jatuh cinta.',
        danmaku: [
          { id: 'dm20', timeSec: 6, text: 'Visual pemain prianya gak ada obat ganteng bgt 😭❤️', color: '#ff85c0' },
          { id: 'dm21', timeSec: 18, text: 'Biasanya yang bikin aturan dia sendiri yang langgar wkwk', color: '#ffd666' },
          { id: 'dm22', timeSec: 35, text: 'Chemistry mereka dapet bangeeet!', color: '#ff4d4f' }
        ],
        choices: {
          id: 'c2-1',
          prompt: 'Tae-mu mendekat dan memegang dagu Eun-seo dengan tatapan mengintimidasi. Bagaimana Eun-seo bereaksi?',
          options: [
            {
              label: 'Tatap matanya balik tanpa rasa takut',
              description: 'Tunjukkan bahwa Eun-seo bukan wanita lemah yang bisa dipermainkan.',
              outcomeSummary: 'Tae-mu terkejut melihat keberanian Eun-seo, dan senyuman misterius muncul di bibirnya.'
            },
            {
              label: 'Tepis tangannya dan ingatkan pasal kontrak',
              description: 'Jaga jarak profesional sesuai perjanjian hitam di atas putih.',
              outcomeSummary: 'Tae-mu mendengus kagum. "Bagus, kamu wanita pertama yang menolak sentuhanku."'
            }
          ]
        }
      },
      {
        id: 'd2-e2',
        episodeNumber: 2,
        title: 'Pelukan di Depan Kamera Wartawan',
        duration: '02:15',
        durationSec: 135,
        thumbnail: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Saat paparazzi mengepung mereka di lobi hotel bintang lima, Tae-mu tiba-tiba menarik pinggang Eun-seo ke pelukannya.',
        danmaku: [
          { id: 'dm23', timeSec: 10, text: 'JANTUNGA KU MAU COPOT SCENE INII', color: '#ff4d4f' },
          { id: 'dm24', timeSec: 22, text: 'Tae-mu tatapannya melelehkan kutub utara 🫠', color: '#ff85c0' }
        ]
      },
      {
        id: 'd2-e3',
        episodeNumber: 3,
        title: 'Rahasia Kotak Musik Antik',
        duration: '02:20',
        durationSec: 140,
        thumbnail: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
        isVip: true,
        costCoins: 20,
        synopsis: 'Eun-seo tanpa sengaja membuka ruangan terlarang di penthouse Tae-mu dan menemukan foto masa kecilnya sendiri.',
        danmaku: [
          { id: 'dm25', timeSec: 14, text: 'PLOT TWIST MEREKA UDAH KETEMU PAS KECIL?? 😱', color: '#722ed1' }
        ]
      }
    ],
    reviews: [
      {
        id: 'rev-3',
        userName: 'Dewi Lestari',
        userAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        date: '3 jam lalu',
        comment: 'Drakor pernikahan kontrak paling bikin baper tahun ini! Slow burn tapi gemes banget.',
        likes: 512
      }
    ]
  },
  {
    id: 'drama-3',
    title: 'Kembalinya Sang Ratu Bisnis yang Dikhianati',
    originalTitle: 'Rebirth of the Phoenix Empress',
    tagline: 'Dilemparkan dari tebing oleh suami dan adik angkat, terlahir kembali dengan kekuatan mutlak.',
    synopsis: 'Lin Yue, pewaris konglomerasi farmasi terbesar, diracuni di hari ulang tahun pernikahannya. Namun sebuah batu giok kuno memutar waktu 5 tahun ke belakang. Berbekal ingatan masa depan dan kecerdasan tanpa ampun, Lin Yue bersumpah menghancurkan semua musuhnya satu per satu.',
    category: 'cdrama',
    genres: ['Balas Dendam', 'Fantasi & Reinkarnasi', 'CEO & Pewaris'],
    posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&auto=format&fit=crop&q=80',
    rating: 9.7,
    views: '18.9M',
    totalEpisodes: 24,
    status: 'Tamat',
    releaseYear: 2024,
    country: 'Tiongkok',
    matchScore: 98,
    isTrending: true,
    isTop10: 3,
    cast: [
      { name: 'Zhao Liying Chen', role: 'Lin Yue (Sang Ratu Phoenix)', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80' },
      { name: 'Wang Dylan Xu', role: 'Tuan Shen (Dewa Bisnis Misterius)', avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd3-e1',
        episodeNumber: 1,
        title: 'Matahari Terbit Kembali dari Neraka',
        duration: '02:30',
        durationSec: 150,
        thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Membuka mata di gaun pengantin 5 tahun silam, Lin Yue tersenyum dingin menatap pria munafik di hadapannya.',
        danmaku: [
          { id: 'dm30', timeSec: 5, text: 'Ratu Lin Yue mode savage on fire!! 💅🔥', color: '#ff4d4f' },
          { id: 'dm31', timeSec: 20, text: 'Adik tirinya pura-pura polos jijik bgt liatnya', color: '#fa8c16' }
        ]
      },
      {
        id: 'd3-e2',
        episodeNumber: 2,
        title: 'Menampar Adik Tiri di Pesta Saham',
        duration: '02:10',
        durationSec: 130,
        thumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Lin Yue membongkar rekaman suara pengkhianatan adik tirinya di layar proyektor ruang rapat direksi.',
        danmaku: [
          { id: 'dm32', timeSec: 12, text: 'PLAKK!! PUAS BANGET TAMPAARANNYA 🤣', color: '#52c41a' }
        ]
      }
    ],
    reviews: [
      {
        id: 'rev-4',
        userName: 'Maya Putri',
        userAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        date: 'Kemarin',
        comment: 'Dracin terkeren! Karakter ceweknya bener-bener cerdas, gak ada kata ampun buat pengkhianat.',
        likes: 420
      }
    ]
  },
  {
    id: 'drama-4',
    title: 'Ikatan Takdir Menteng',
    originalTitle: 'Sinetron Modern: Menteng Dynasty',
    tagline: 'Perebutan tahta keluarga konglomerat lama di balik gemerlap kawasan paling elit ibu kota.',
    synopsis: 'Keluarga Soedirdjo memegang kendali atas separuh tanah di pusat Jakarta. Ketika sang kakek jatuh koma tanpa meninggalkan wasiat sah, tiga cucu dari latar belakang berbeda saling beradu strategi di antara intrik cinta dan politik keluarga.',
    category: 'indonesia',
    genres: ['Keluarga & Rahasia', 'Misteri & Thriller', 'Romantis'],
    posterUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80',
    rating: 9.5,
    views: '8.4M',
    totalEpisodes: 20,
    status: 'On-going',
    releaseYear: 2024,
    country: 'Indonesia',
    matchScore: 94,
    isTrending: false,
    isTop10: 4,
    cast: [
      { name: 'Adipati Wicaksana', role: 'Radit Soedirdjo', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80' },
      { name: 'Amanda Manopo Syahputri', role: 'Nadia (Anak Angkat Rahasia)', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd4-e1',
        episodeNumber: 1,
        title: 'Malam Wasiat Terbakar',
        duration: '02:45',
        durationSec: 165,
        thumbnail: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Sebuah brankas tua di rumah kolonial Menteng dibuka, namun surat aslinya telah hilang digantikan bunga mawar hitam.',
        danmaku: [
          { id: 'dm40', timeSec: 14, text: 'Vibe sinetron kualitas bioskop cinematik banget!', color: '#ffd666' }
        ]
      }
    ],
    reviews: [
      {
        id: 'rev-5',
        userName: 'Rian Firdaus',
        userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        date: '3 hari lalu',
        comment: 'Sinematografinya juara, kelas Menteng beneran berasa mewahnya.',
        likes: 110
      }
    ]
  },
  {
    id: 'drama-5',
    title: 'Cinta di Bawah Gerimis Seoul',
    originalTitle: 'Raindrop Melody in Hongdae',
    tagline: 'Dua musisi jalanan yang saling membenci di siang hari, tak sengaja menjadi duet misterius di malam hari.',
    synopsis: 'Ji-hoon gitaris indie dingin yang kehilangan impiannya, bertemu dengan Hae-won gadis barista yang bernyanyi dengan topeng kelinci. Lewat lirik lagu dan hujan malam di jalanan Hongdae, mereka menyembuhkan luka masa lalu.',
    category: 'kdrama',
    genres: ['Romantis', 'Komedi'],
    posterUrl: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&auto=format&fit=crop&q=80',
    rating: 9.9,
    views: '22.1M',
    totalEpisodes: 12,
    status: 'Tamat',
    releaseYear: 2024,
    country: 'Korea Selatan',
    matchScore: 99,
    isTrending: true,
    isTop10: 5,
    cast: [
      { name: 'Cha Eun-woo Lim', role: 'Lee Ji-hoon', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80' },
      { name: 'IU Lee Ji-eun', role: 'Song Hae-won', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd5-e1',
        episodeNumber: 1,
        title: 'Payung Kuning yang Tertukar',
        duration: '02:50',
        durationSec: 170,
        thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Hujan deras mendadak mengguyur halte bus Hongdae. Ji-hoon mengambil payung kuning bernoda cat milik Hae-won.',
        danmaku: [
          { id: 'dm50', timeSec: 10, text: 'Aduhh manis bgt senyumnya Jihoon 🥹💗', color: '#ff85c0' },
          { id: 'dm51', timeSec: 25, text: 'OST-nya bikin pengen jatuh cinta lagi', color: '#ffd666' }
        ]
      }
    ],
    reviews: [
      {
        id: 'rev-6',
        userName: 'Nadya Syahrini',
        userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        date: 'Kemarin',
        comment: 'Warm & healing banget! Wajib ditonton pas lagi cape abis kerja seharian.',
        likes: 670
      }
    ]
  },
  {
    id: 'drama-6',
    title: 'Pedang Abadi dan Bunga Teratai',
    originalTitle: 'Sword of the Immortal Lotus',
    tagline: 'Kultivasi seribu tahun terhalang oleh sumpah suci dan iblis cinta abadi.',
    synopsis: 'Pendekar agung dari Puncak Salju turun ke dunia fana untuk menumpas siluman rubah berkepala sembilan, namun justru jatuh hati pada tabib jelata yang membawa separuh jiwa teratai miliknya.',
    category: 'cdrama',
    genres: ['Fantasi & Reinkarnasi', 'Romantis'],
    posterUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1200&auto=format&fit=crop&q=80',
    rating: 9.4,
    views: '16.5M',
    totalEpisodes: 30,
    status: 'Tamat',
    releaseYear: 2023,
    country: 'Tiongkok',
    matchScore: 92,
    isTrending: false,
    cast: [
      { name: 'Xiao Zhan Chen', role: 'Pendekar Bai Chen', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd6-e1',
        episodeNumber: 1,
        title: 'Bunga Teratai Meneteskan Darah',
        duration: '02:20',
        durationSec: 140,
        thumbnail: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Pertarungan di atas danau beku membuka takdir masa lalu 500 tahun yang terlupakan.',
        danmaku: [
          { id: 'dm60', timeSec: 8, text: 'CGI pedangnya gila keren banget!', color: '#13c2c2' }
        ]
      }
    ],
    reviews: []
  },
  {
    id: 'drama-7',
    title: 'Reinkarnasi Istri Kedua Sang Konglomerat',
    originalTitle: 'Revenge of the Second Wife',
    tagline: 'Kalian kira aku gadis desa yang naif? Aku pemilik 51% saham perusahaan kalian!',
    synopsis: 'Dibuang ke pedesaan saat hamil anak kembar, Viona kembali 6 tahun kemudian sebagai pemegang saham misterius yang memborong hutang keluarga suaminya.',
    category: 'short_vertical',
    genres: ['Balas Dendam', 'CEO & Pewaris', 'Keluarga & Rahasia'],
    posterUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&auto=format&fit=crop&q=80',
    rating: 9.7,
    views: '28.3M',
    totalEpisodes: 15,
    status: 'Tamat',
    releaseYear: 2024,
    country: 'Indonesia / Asia',
    matchScore: 98,
    isTrending: true,
    isTop10: 6,
    cast: [
      { name: 'Natasha Wilona Hartono', role: 'Viona (Madam V)', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd7-e1',
        episodeNumber: 1,
        title: 'Kembalinya Mobil Limosin Berlapis Emas',
        duration: '01:45',
        durationSec: 105,
        thumbnail: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Pesta pernikahan mantan suami terhenti seketika saat dua anak kembar imut turun dari limosin mewah bersama pengawal berbadan tegap.',
        danmaku: [
          { id: 'dm70', timeSec: 6, text: 'ANAK KEMBARNYA MIRIP BAPAKNYA PARAH WKWK', color: '#ff4d4f' },
          { id: 'dm71', timeSec: 19, text: 'Madam V mode dendam kesumat!', color: '#ffd666' }
        ]
      }
    ],
    reviews: []
  },
  {
    id: 'drama-8',
    title: 'Dokter Bedah Jenius dari Masa Lalu',
    originalTitle: 'Joseon Surgeon in Modern Gangnam',
    tagline: 'Tabib kekaisaran terlempar ke ruang operasi rumah sakit paling canggih di dunia.',
    synopsis: 'Dengan jarum perak dan pengetahuan akupunktur kuno, tabib agung Lee Seung-woo menyelamatkan pasien kritis yang divonis meninggal oleh mesin medis modern, membingungkan para profesor kedokteran.',
    category: 'kdrama',
    genres: ['Fantasi & Reinkarnasi', 'Misteri & Thriller'],
    posterUrl: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&auto=format&fit=crop&q=80',
    backdropUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=1200&auto=format&fit=crop&q=80',
    rating: 9.6,
    views: '10.3M',
    totalEpisodes: 16,
    status: 'Tamat',
    releaseYear: 2024,
    country: 'Korea Selatan',
    matchScore: 95,
    isTrending: false,
    cast: [
      { name: 'Lee Dong-wook Kim', role: 'Lee Seung-woo', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80' }
    ],
    episodes: [
      {
        id: 'd8-e1',
        episodeNumber: 1,
        title: 'Jarum Perak Menembus Petir',
        duration: '02:30',
        durationSec: 150,
        thumbnail: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&auto=format&fit=crop&q=80',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        isVip: false,
        costCoins: 0,
        synopsis: 'Tersengat petir di istana Dinasti Joseon, ia terbangun di ranjang UGD rumah sakit Gangnam.',
        danmaku: [
          { id: 'dm80', timeSec: 12, text: 'Reaksi dia pas liat smartphone kocak bgt 🤣', color: '#52c41a' }
        ]
      }
    ],
    reviews: []
  }
];

export const DRAMA_GENRES = [
  'Semua Genre',
  'Balas Dendam',
  'CEO & Pewaris',
  'Romantis',
  'Pernikahan Kontrak',
  'Fantasi & Reinkarnasi',
  'Keluarga & Rahasia',
  'Misteri & Thriller',
  'Komedi'
];

export const DRAMA_CATEGORIES = [
  { id: 'all', label: 'Semua Drama', icon: 'Sparkles' },
  { id: 'short_vertical', label: 'Drama Pendek Reel (FYP)', icon: 'Flame' },
  { id: 'kdrama', label: 'K-Drama Populer', icon: 'Tv' },
  { id: 'cdrama', label: 'C-Drama / Dracin', icon: 'Film' },
  { id: 'indonesia', label: 'Sinetron & Seri Indo', icon: 'Clapperboard' },
];

export const TRENDING_TAGS = [
  '#CEODingin',
  '#BalasDendamMertua',
  '#PernikahanKontrak',
  '#PewarisRahasia',
  '#ReinkarnasiRatu',
  '#DrakorRomantis',
  '#MilyarderMenyamar'
];
