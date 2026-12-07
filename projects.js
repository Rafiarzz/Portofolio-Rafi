/* ==========================================================================
   DATA PROJECT & DOKUMENTASI
   --------------------------------------------------------------------------
   Cara menambah bukti/dokumentasi project:
   1. Simpan file di folder  assets/projects/<nama-project>/
   2. Tambahkan satu baris di array `docs` project yang sesuai, contoh:

      { type: "image", src: "assets/projects/yagi/prototype.webp",
        caption: "Prototype pengarah antena Yagi", alt: "Foto prototype" },

      { type: "video", src: "assets/projects/yagi/demo.mp4",
        caption: "Demo rotasi otomatis 360°" },

      { type: "video", src: "https://www.youtube.com/embed/VIDEO_ID",
        caption: "Video demo di YouTube" },

   Tipe yang tersedia:
     image   -> foto / screenshot / grafik   (src wajib, thumb opsional)
     video   -> file .mp4 atau link embed YouTube
     diagram -> diagram SVG dari <template id="..."> di index.html (tpl wajib)
   Urutan di array = urutan tampil. Item pertama dipakai sebagai cover.
   ========================================================================== */

window.PROJECTS = {
  yagi: {
    kicker: "Tugas Akhir · Telekomunikasi",
    title: "Sistem Pengarahan Otomatis untuk Antena Yagi",
    summary:
      "Sistem otomatis untuk mengarahkan dan mengukur pola radiasi antena Yagi menggunakan motor stepper NEMA 23, ESP32, driver TB6600, HackRF One, receiver ML521B, MQTT, dan Node-RED.",
    points: [
      "Rotasi otomatis 360° dengan pengaturan titik pengukuran.",
      "Integrasi MQTT untuk komunikasi perangkat dan monitoring.",
      "Node-RED sebagai orkestrator proses dan pencatatan data.",
      "Eksperimen RF menggunakan transmitter 134 MHz dan receiver."
    ],
    tags: ["ESP32", "NEMA 23", "TB6600", "HackRF One", "MQTT", "Node-RED", "RF"],
    docs: [
      {
        type: "image",
        src: "assets/img/sidang.webp",
        alt: "Rafi Arzaki bersama dosen penguji di depan layar presentasi sidang Tugas Akhir",
        label: "Foto",
        caption: "Sidang Tugas Akhir D3 Teknik Telekomunikasi, Politeknik Negeri Bandung."
      },
      {
        type: "diagram",
        tpl: "dg-yagi-arch",
        label: "Diagram",
        caption:
          "Arsitektur sistem: Node-RED mengirim perintah lewat MQTT ke ESP32, yang menggerakkan motor NEMA 23 melalui driver TB6600. Receiver membaca sinyal 134 MHz dari antena Yagi dan datanya dicatat oleh Node-RED."
      },
      {
        type: "diagram",
        tpl: "dg-yagi-flow",
        label: "Alur",
        caption:
          "Alur pengukuran otomatis: atur titik ukur, putar antena, ukur sinyal, catat data, lalu ulangi sampai sudut 360° untuk menyusun pola radiasi."
      }
      /* Tambahkan dokumentasi baru di sini, contoh:
      ,{ type: "image", src: "assets/projects/yagi/prototype.webp",
         caption: "Prototype pengarah antena Yagi", alt: "Foto prototype" }
      */
    ]
  },

  iot: {
    kicker: "Eksperimen · IoT",
    title: "IoT Monitoring & MQTT",
    summary:
      "Eksperimen IoT dengan ESP32, sensor, MQTT broker, Node-RED, dan dashboard untuk monitoring data secara realtime.",
    points: [
      "Data sensor dikirim dari ESP32 ke broker MQTT dengan pola publish/subscribe.",
      "Node-RED mengolah data dan menampilkannya di dashboard realtime.",
      "Jalur balik untuk mengirim perintah ke aktuator."
    ],
    tags: ["ESP32", "MQTT", "Node-RED", "Mosquitto"],
    docs: [
      {
        type: "diagram",
        tpl: "dg-iot",
        label: "Diagram",
        caption:
          "Alur data IoT: sensor dibaca ESP32, dikirim ke MQTT broker, diolah Node-RED, lalu tampil di dashboard. Perintah ke aktuator mengalir di jalur sebaliknya."
      }
    ]
  },

  network: {
    kicker: "Laboratorium · Networking",
    title: "Networking Lab",
    summary:
      "Perancangan dan simulasi jaringan menggunakan Cisco Packet Tracer dengan pemahaman routing, addressing, dan network troubleshooting. Kompetensinya dibuktikan lewat tiga modul CCNA dari Cisco Networking Academy.",
    points: [
      "CCNA: Introduction to Networks (Desember 2024).",
      "CCNA: Switching, Routing, and Wireless Essentials (Juli 2025).",
      "CCNA: Enterprise Networking, Security, and Automation (Juni 2026)."
    ],
    tags: ["Cisco", "Networking", "Packet Tracer"],
    docs: [
      {
        type: "image",
        src: "assets/img/cert-ccna-itn.webp",
        thumb: "assets/img/cert-ccna-itn-thumb.webp",
        alt: "Sertifikat CCNA Introduction to Networks atas nama Rafi Arzaki",
        label: "Sertifikat",
        caption: "CCNA: Introduction to Networks · Cisco Networking Academy · 20 Des 2024."
      },
      {
        type: "image",
        src: "assets/img/cert-ccna-srwe.webp",
        thumb: "assets/img/cert-ccna-srwe-thumb.webp",
        alt: "Sertifikat CCNA Switching, Routing, and Wireless Essentials atas nama Rafi Arzaki",
        label: "Sertifikat",
        caption: "CCNA: Switching, Routing, and Wireless Essentials · Cisco Networking Academy · 14 Jul 2025."
      },
      {
        type: "image",
        src: "assets/img/cert-ccna-ensa.webp",
        thumb: "assets/img/cert-ccna-ensa-thumb.webp",
        alt: "Sertifikat CCNA Enterprise Networking, Security, and Automation atas nama Rafi Arzaki",
        label: "Sertifikat",
        caption: "CCNA: Enterprise Networking, Security, and Automation · Cisco Networking Academy · 1 Jun 2026."
      }
    ]
  },

  data: {
    kicker: "Analisis · Data & Automation",
    title: "Data & Automation",
    summary:
      "Pengolahan data dan automation workflow menggunakan Python, Pandas, scikit-learn, Google Colab, dan Looker Studio. Dasar-dasarnya dibuktikan lewat kursus Kaggle.",
    points: [
      "Python untuk pengolahan dan analisis data.",
      "Dasar machine learning dengan scikit-learn.",
      "Interpretasi model lewat Machine Learning Explainability."
    ],
    tags: ["Python", "Pandas", "scikit-learn", "Colab", "Looker Studio"],
    docs: [
      {
        type: "image",
        src: "assets/img/cert-kaggle-python.webp",
        thumb: "assets/img/cert-kaggle-python-thumb.webp",
        alt: "Sertifikat Kaggle kursus Python atas nama Rafi Arzaki",
        label: "Sertifikat",
        caption: "Kaggle Learn: Python · 11 Agu 2025."
      },
      {
        type: "image",
        src: "assets/img/cert-kaggle-ml.webp",
        thumb: "assets/img/cert-kaggle-ml-thumb.webp",
        alt: "Sertifikat Kaggle kursus Intro to Machine Learning atas nama Rafi Arzaki",
        label: "Sertifikat",
        caption: "Kaggle Learn: Intro to Machine Learning · 2025."
      },
      {
        type: "image",
        src: "assets/img/cert-kaggle-mlx.webp",
        thumb: "assets/img/cert-kaggle-mlx-thumb.webp",
        alt: "Sertifikat Kaggle kursus Machine Learning Explainability atas nama Rafi Arzaki",
        label: "Sertifikat",
        caption: "Kaggle Learn: Machine Learning Explainability · 2026."
      }
    ]
  }
};
