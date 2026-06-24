/* ===================================================
   3D YILDIZLAR (CANLI PARLAMA - WebGL)
=================================================== */
(function() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

    if (!gl) return;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize);

    const vsSource = `
        attribute vec2 aPos; attribute float aSize; attribute vec3 aColor; attribute float aPhase; attribute float aSpeed;
        uniform float uTime; uniform float uDarkMode; varying vec3 vColor; varying float vAlpha;
        void main() {
            vec2 pos = aPos;
            pos.y += uTime * 0.015 * (aSize * 0.4);
            pos.x -= uTime * 0.005 * (aSize * 0.4);
            pos.x = mod(pos.x + 1.0, 2.0) - 1.0; pos.y = mod(pos.y + 1.0, 2.0) - 1.0;
            gl_Position = vec4(pos, 0.0, 1.0);
            float twinkle = sin(uTime * aSpeed + aPhase);
            gl_PointSize = aSize * (1.0 + twinkle * 0.4); 
            
            // In dark mode (red background), shift some stars to glowing red/orange (embers/sparks)
            vec3 redStar = vec3(1.0, 0.2, 0.15);
            vColor = mix(aColor, redStar, uDarkMode * 0.85); 
            vAlpha = 0.4 + twinkle * 0.6; 
        }
    `;
    const fsSource = `
        precision mediump float; varying vec3 vColor; varying float vAlpha;
        void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            if (d > 1.0) discard;
            float circle = 1.0 - d; float core = smoothstep(0.8, 0.0, d);
            gl_FragColor = vec4(vColor * (circle + core), vAlpha * circle);
        }
    `;

    function compileShader(type, src) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(prog); gl.useProgram(prog);

    const N = 350; const pos = new Float32Array(N * 2); const sizes = new Float32Array(N);
    const colors = new Float32Array(N * 3); const phases = new Float32Array(N); const speeds = new Float32Array(N);
    const palette = [ [1.0, 1.0, 1.0], [0.85, 0.95, 1.0], [0.6, 0.85, 1.0], [1.0, 0.98, 0.9] ];

    for (let i = 0; i < N; i++) {
        pos[i*2] = (Math.random() * 2 - 1); pos[i*2+1] = (Math.random() * 2 - 1);
        sizes[i] = Math.random() * 3.5 + 1.0; 
        const c = palette[Math.floor(Math.random() * palette.length)];
        colors[i*3] = c[0]; colors[i*3+1] = c[1]; colors[i*3+2] = c[2];
        phases[i] = Math.random() * Math.PI * 2; speeds[i] = Math.random() * 2.0 + 0.5;   
    }

    function createBuf(data, attr, size) {
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, attr);
        if (loc !== -1) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        }
    }

    createBuf(pos, 'aPos', 2); createBuf(sizes, 'aSize', 1); createBuf(colors, 'aColor', 3); createBuf(phases, 'aPhase', 1); createBuf(speeds, 'aSpeed', 1);

    const uTime = gl.getUniformLocation(prog, 'uTime');
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const uDarkMode = gl.getUniformLocation(prog, 'uDarkMode');
    let start = performance.now();
    function draw(now) {
        gl.uniform1f(uTime, (now - start) / 1000);
        
        // Pass 1.0 if body has dark-mode, else 0.0
        const isDark = document.body.classList.contains('dark-mode') ? 1.0 : 0.0;
        gl.uniform1f(uDarkMode, isDark);
        
        gl.clearColor(0.0, 0.0, 0.0, 0.0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, N); requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
})();

/* ===================================================
   TEMA GEÇİŞİ (SCROLL TABANLI OTO VE MANUEL TOGGLE)
=================================================== */
window.addEventListener('scroll', () => { 
    const nav = document.getElementById('navbar');
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 60); 
});

const projSection = document.getElementById('projeler');
const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { 
        if (!document.body.classList.contains('manual-theme')) {
            document.body.classList.toggle('dark-mode', e.isIntersecting); 
        }
    });
}, { threshold: 0.35 });
if (projSection) obs.observe(projSection);

function initThemeToggle() {
    const toggleBtn = document.getElementById('themeToggleBtn');
    if (!toggleBtn) return;
    
    // Check initial state
    let isDark = localStorage.getItem('theme') === 'dark';
    if (isDark) {
        document.body.classList.add('dark-mode');
        document.body.classList.add('manual-theme');
    }
    
    toggleBtn.addEventListener('click', () => {
        isDark = !document.body.classList.contains('dark-mode');
        document.body.classList.add('manual-theme'); // lock scroll interaction
        document.body.classList.toggle('dark-mode', isDark);
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
}

/* ===================================================
   FARE TIKLAMA EFEKTİ
=================================================== */
document.addEventListener('click', (e) => {
    const target = e.target.closest('a, button, .card, .close-btn, .badge, .sidebar-toggle, .sidebar-item, .perfume-item img, .modal-gallery img, .theme-toggle, .lightbox-close, .lightbox-nav');
    if (target && (e.target.closest('.lightbox-nav') || e.target.closest('#lightboxImg') || e.target.closest('.modal-gallery img') || e.target.closest('.perfume-item img'))) {
        // Don't clutter gallery interactions
    }

    const burst = document.createElement('div');
    burst.className = 'click-burst';
    burst.style.left = e.clientX + 'px';
    burst.style.top = e.clientY + 'px';
    
    const beamY = document.createElement('div'); beamY.className = 'beam beam-y';
    const beamX = document.createElement('div'); beamX.className = 'beam beam-x';
    const beamD1 = document.createElement('div'); beamD1.className = 'beam beam-d1';
    const beamD2 = document.createElement('div'); beamD2.className = 'beam beam-d2';
    const core = document.createElement('div'); core.className = 'core';
    
    burst.appendChild(beamY); burst.appendChild(beamX); burst.appendChild(beamD1); burst.appendChild(beamD2); burst.appendChild(core);
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 500);
});

/* ===================================================
   MODAL (AÇILIR PENCERE)
=================================================== */
const modalData = {
    yazilim: {
        tr: {
            title: 'Yazılım & Tasarım', sub: '// PyQt5 · SQLite · Tinkercad · Otomasyon',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=500&q=80&auto=format&fit=crop" alt="Python kodu" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&q=80&auto=format&fit=crop" alt="Devre" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=500&q=80&auto=format&fit=crop" alt="Yazılım geliştirme" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&q=80&auto=format&fit=crop" alt="Veritabanı" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1550439062-609e1531270e?w=500&q=80&auto=format&fit=crop" alt="Programlama" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1605379399642-870262d3d051?w=500&q=80&auto=format&fit=crop" alt="Sunucu ve Sistem" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Taraftar Bilet Otomasyonu:</strong> Tribün kültürünü ve teknolojik altyapıyı bir araya getirerek, PyQt5 ve SQLite mimarisiyle kapsamlı bir taraftar bilet otomasyonu geliştirdim. Kullanıcı kaydı, biletleme süreçleri ve veritabanı yönetimini tek bir masaüstü uygulamasında kusursuz bir performansla entegre ettim.<br><br>
                    <strong>Kütüphane Yönetim Sistemi:</strong> Python ile sıfırdan kurduğum kütüphane otomasyon sistemi; kitap kayıt, üye takibi ve gecikme cezası hesabını otomatik yönetiyor.<br><br>
                    <strong>Tinkercad Devreleri:</strong> CD4511 gibi entegrelerle dijital saat ve sayaç devreleri tasarlayarak donanım tarafımı da sürekli canlı tutuyorum. Fiziksel prototiplemeden önce sanal test yapmak mimari vizyonumu güçlendiriyor.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Python 3</span> <span class="modal-tag">PyQt5</span> <span class="modal-tag">SQLite</span>
                    <span class="modal-tag">Tinkercad</span> <span class="modal-tag">Masaüstü Uygulama</span> <span class="modal-tag">Veri Tabanı</span>
                </div>
            `
        },
        en: {
            title: 'Software & Design', sub: '// PyQt5 · SQLite · Tinkercad · Automation',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=500&q=80&auto=format&fit=crop" alt="Python code" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&q=80&auto=format&fit=crop" alt="Circuit" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=500&q=80&auto=format&fit=crop" alt="Software development" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&q=80&auto=format&fit=crop" alt="Database" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1550439062-609e1531270e?w=500&q=80&auto=format&fit=crop" alt="Programming" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1605379399642-870262d3d051?w=500&q=80&auto=format&fit=crop" alt="Server and System" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Fan Ticket Automation:</strong> Integrating tribune culture and technological infrastructure, I developed a comprehensive ticket automation system with PyQt5 and SQLite architecture. I integrated user registration, ticketing processes, and database management into a single desktop application with seamless performance.<br><br>
                    <strong>Library Management System:</strong> The library automation system I built from scratch with Python automatically manages book registration, member tracking, and overdue fine calculations.<br><br>
                    <strong>Tinkercad Circuits:</strong> I design digital clock and counter circuits using CD4511 decoders and logic gates to keep my hardware skills active. Testing virtually before physical prototyping strengthens my architectural vision.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Python 3</span> <span class="modal-tag">PyQt5</span> <span class="modal-tag">SQLite</span>
                    <span class="modal-tag">Tinkercad</span> <span class="modal-tag">Desktop App</span> <span class="modal-tag">Database</span>
                </div>
            `
        }
    },
    oyun: {
        tr: {
            title: 'Oyun Dünyam', sub: '// Rekabetçi · FPS · MOBA · Atmosfer',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1551103782-8ab07afd45c1?w=600&q=90&auto=format&fit=crop" alt="Gaming setup" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=600&q=90&auto=format&fit=crop" alt="Horror game" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&q=90&auto=format&fit=crop" alt="Matrix / kod" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=600&q=90&auto=format&fit=crop" alt="Gaming controller" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&q=90&auto=format&fit=crop" alt="Dark gaming" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1580327344181-c1163234e5a0?w=600&q=90&auto=format&fit=crop" alt="Strategy game" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Favori Oyunlarım:</strong> League of Legends, Battlefield ve Counter-Strike 2 gibi oyunları oynamayı çok severim. Arkadaşlarımla takım halinde stratejiler geliştirmek ve rekabetçi arenalarda mücadele etmek benim için harika bir deşarj yöntemi.<br><br>
                    <strong>Atmosfer & Sistem Tasarımı:</strong> RE2 Remake ve Amnesia: The Dark Descent gibi korku-hayatta kalma oyunlarını da oynamayı severim. Bu tarz oyunların sahneleme tekniklerini, ses tasarımlarını ve oyuncuda yarattığı psikolojik gerilim mekanizmalarını bir mühendis gözüyle analiz etmek zihnimi canlı tutuyor.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">League of Legends</span> <span class="modal-tag">Battlefield</span> <span class="modal-tag">Counter-Strike 2</span>
                    <span class="modal-tag">Rekabetçi Oyunlar</span> <span class="modal-tag">Sistem Tasarımı</span>
                </div>
            `
        },
        en: {
            title: 'My Gaming World', sub: '// Competitive · FPS · MOBA · Atmosphere',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1551103782-8ab07afd45c1?w=600&q=90&auto=format&fit=crop" alt="Gaming setup" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=600&q=90&auto=format&fit=crop" alt="Horror game" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&q=90&auto=format&fit=crop" alt="Matrix / code" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=600&q=90&auto=format&fit=crop" alt="Gaming controller" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600&q=90&auto=format&fit=crop" alt="Dark gaming" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1580327344181-c1163234e5a0?w=600&q=90&auto=format&fit=crop" alt="Strategy game" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>My Favorite Games:</strong> I love playing games like League of Legends, Battlefield, and Counter-Strike 2. Developing strategies as a team with my friends and competing in arenas is a great way for me to unwind.<br><br>
                    <strong>Atmosphere & System Design:</strong> I also enjoy survival horror games like Resident Evil 2 Remake and Amnesia: The Dark Descent. Analyzing staging techniques, sound design, and psychological tension mechanisms from an engineer's perspective keeps my mind sharp.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">League of Legends</span> <span class="modal-tag">Battlefield</span> <span class="modal-tag">Counter-Strike 2</span>
                    <span class="modal-tag">Competitive Games</span> <span class="modal-tag">System Design</span>
                </div>
            `
        }
    },
    yasam: {
        tr: {
            title: 'Hobilerim', sub: '// Parfüm · Müzik · Futbol · Doğa · Aktiviteler',
            body: `
                <div class="perfume-gallery">
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400&q=80" alt="Niche Kokular" class="gallery-trigger">
                    </div>
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&q=80" alt="Erkek Parfüm" class="gallery-trigger">
                    </div>
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80" alt="Müzik & Kulaklık" class="gallery-trigger">
                    </div>
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&q=80" alt="Odunsu Notalar" class="gallery-trigger">
                    </div>
                </div>

                <div class="modal-gallery" style="margin-top:10px">
                    <!-- Stadyum, Doğa ve Arkadaşlar Görselleri -->
                    <img src="stadyum.png" alt="Bursaspor Stadyum Tribün Atmosferi" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=500&q=80" alt="Doğa Yürüyüşü" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?w=500&q=80" alt="Sosyal Aktiviteler" class="gallery-trigger">
                </div>

                <div class="modal-text" style="margin-top:20px">
                    <strong>Koku Tutkusu:</strong> Parfümlerle ilgilenmeyi, kokulara ilgi duymayı çok seviyorum. Özellikle Dior Sauvage, Xerjoff ve MFK gibi derinliği ve karakteri olan, imza niteliği taşıyan kokular koleksiyonumun favorileri.<br><br>
                    <strong>Müzik Dünyam:</strong> Müzik dinlemeyi çok seviyorum; rap'ten pop'a, R&B'den elektronik müziğe kadar farklı türleri keşfetmek benim için vazgeçilmez. Her anın, her ruh halinin kendine özel bir şarkısı var ve o anı yakalayan doğru müziği bulmak beni mutlu ediyor.<br><br>
                    <strong>Tribün & Doğa:</strong> Hafta sonları Bursaspor'un maçlarına gitmek, o tribün ruhunu ve coşkusunu hissetmek en büyük deşarj yöntemim. Bunun dışında doğada vakit geçirmeyi, arkadaşlarımla farklı sosyal aktiviteler yaparak hayatın tadını çıkarmayı seviyorum.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Dior Sauvage</span> <span class="modal-tag">Xerjoff</span> <span class="modal-tag">Kurkdjian</span>
                    <span class="modal-tag">Müzik</span> <span class="modal-tag">Bursaspor</span> <span class="modal-tag">Doğa</span> <span class="modal-tag">Aktivite</span>
                </div>
            `
        },
        en: {
            title: 'My Hobbies', sub: '// Perfume · Music · Soccer · Nature · Activities',
            body: `
                <div class="perfume-gallery">
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400&q=80" alt="Niche Fragrances" class="gallery-trigger">
                    </div>
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&q=80" alt="Men Perfume" class="gallery-trigger">
                    </div>
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80" alt="Music & Headphones" class="gallery-trigger">
                    </div>
                    <div class="perfume-item">
                        <img src="https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&q=80" alt="Woody Notes" class="gallery-trigger">
                    </div>
                </div>

                <div class="modal-gallery" style="margin-top:10px">
                    <!-- Stadium, Nature and Friends Images -->
                    <img src="stadyum.png" alt="Bursaspor Stadium Tribune Atmosphere" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=500&q=80" alt="Nature Hiking" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?w=500&q=80" alt="Social Activities" class="gallery-trigger">
                </div>

                <div class="modal-text" style="margin-top:20px">
                    <strong>Fragrance Passion:</strong> I love learning about perfumes and discovering different scents. Signature fragrances with depth and character like Dior Sauvage, Xerjoff, and Maison Francis Kurkdjian are the favorites of my collection.<br><br>
                    <strong>My Music World:</strong> I listen to music constantly; exploring genres from rap to pop, R&B to electronic music is essential to me. Every moment and mood has its own special soundtrack, and finding the music that captures the moment makes me happy.<br><br>
                    <strong>Tribune & Nature:</strong> Going to Bursaspor matches on weekends and feeling that passion and excitement in the stands is my favorite way to recharge. Apart from that, I love spending time in nature and enjoying life with friends through various social activities.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Dior Sauvage</span> <span class="modal-tag">Xerjoff</span> <span class="modal-tag">Kurkdjian</span>
                    <span class="modal-tag">Music</span> <span class="modal-tag">Bursaspor</span> <span class="modal-tag">Nature</span> <span class="modal-tag">Activity</span>
                </div>
            `
        }
    },
    donanim: {
        tr: {
            title: 'Gömülü Sistemler & Donanım', sub: '// Tinkercad · CD4511 · Sayıcılar · Dijital Tasarım',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&q=80&auto=format&fit=crop" alt="Donanım" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80&auto=format&fit=crop" alt="Mikrodenetleyici" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1562408590-e32931084e23?w=500&q=80&auto=format&fit=crop" alt="Devre Kartı" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1563770660941-20978e870e26?w=500&q=80&auto=format&fit=crop" alt="Elektronik Lab" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1581092334651-ddf26d9a09d0?w=500&q=80&auto=format&fit=crop" alt="Mühendislik" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1555664424-778a1e5e1b48?w=500&q=80&auto=format&fit=crop" alt="Teknik Çizim" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Dijital Saat & Sayaç Devreleri:</strong> Tinkercad platformu üzerinde CD4511 dekoder ve lojik kapılar kullanarak dijital saat ve ileri-geri sayıcı devreleri tasarladım. Donanım seviyesinde lojik tasarım prensiplerini ve entegrelerin senkronizasyonunu pratikte uygulayarak test ettim.<br><br>
                    <strong>Donanım Prototipleme:</strong> Fiziksel bileşenlerle çalışmadan önce lojik devrelerin simülasyonunu yaparak sinyal gecikmeleri ve doğruluk analizleri gerçekleştiriyorum. Bu çalışmalar mühendislik yaklaşımımı donanımsal boyuta taşıyor.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Tinkercad</span> <span class="modal-tag">CD4511</span> <span class="modal-tag">Lojik Kapılar</span>
                    <span class="modal-tag">Entegre Devreler</span> <span class="modal-tag">Dijital Tasarım</span> <span class="modal-tag">Prototip</span>
                </div>
            `
        },
        en: {
            title: 'Embedded Systems & Hardware', sub: '// Tinkercad · CD4511 · Counters · Digital Design',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&q=80&auto=format&fit=crop" alt="Hardware" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=500&q=80&auto=format&fit=crop" alt="Microcontroller" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1562408590-e32931084e23?w=500&q=80&auto=format&fit=crop" alt="Circuit Board" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1563770660941-20978e870e26?w=500&q=80&auto=format&fit=crop" alt="Electronics Lab" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1581092334651-ddf26d9a09d0?w=500&q=80&auto=format&fit=crop" alt="Engineering" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1555664424-778a1e5e1b48?w=500&q=80&auto=format&fit=crop" alt="Technical Drawing" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Digital Clock & Counter Circuits:</strong> I designed digital clock and up-down counter circuits on Tinkercad using CD4511 decoders and logic gates. I tested logic design principles and synchronization of integrated circuits at the hardware level.<br><br>
                    <strong>Hardware Prototyping:</strong> Before working with physical components, I perform logic simulations to analyze signal propagation delays and accuracy. These projects extend my engineering approach to the hardware dimension.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Tinkercad</span> <span class="modal-tag">CD4511</span> <span class="modal-tag">Logic Gates</span>
                    <span class="modal-tag">Integrated Circuits</span> <span class="modal-tag">Digital Design</span> <span class="modal-tag">Prototype</span>
                </div>
            `
        }
    },
    deneyim: {
        tr: {
            title: 'Staj & Deneyimler', sub: '// Beyçelik Gestamp · Endüstri 4.0 · Sistem Analizi',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=500&q=80&auto=format&fit=crop" alt="İş Merkezi" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=500&q=80&auto=format&fit=crop" alt="Analiz" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=500&q=80&auto=format&fit=crop" alt="Mühendisler" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=500&q=80&auto=format&fit=crop" alt="Ekip Çalışması" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1427751840561-9852520f8ce8?w=500&q=80&auto=format&fit=crop" alt="Sunum" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1557804506-669a67965ba0?w=500&q=80&auto=format&fit=crop" alt="Planlama" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Beyçelik Gestamp Staj Hazırlığı:</strong> Otomotiv yan sanayi liderlerinden Beyçelik Gestamp bünyesindeki staj sürecim için endüstriyel üretim hatlarındaki otomasyon süreçleri, veri toplama yöntemleri ve kurumsal veri tabanı ihtiyaçları üzerinde çalışmalar yapıyorum.<br><br>
                    <strong>Kurumsal Süreç Analizi:</strong> Fabrika içi otomasyon ve veri akışlarının analiz edilmesi, üretim performans verilerinin takibi için raporlama arayüzleri ve veri tabanı entegrasyon tasarımları üzerinde teorik ve pratik hazırlıklar gerçekleştiriyorum.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Beyçelik Gestamp</span> <span class="modal-tag">Endüstriyel Otomasyon</span> <span class="modal-tag">Veri Analizi</span>
                    <span class="modal-tag">Sistem Analizi</span> <span class="modal-tag">Kurumsal Hazırlık</span>
                </div>
            `
        },
        en: {
            title: 'Internship & Experiences', sub: '// Beyçelik Gestamp · Industry 4.0 · System Analysis',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=500&q=80&auto=format&fit=crop" alt="Business Center" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=500&q=80&auto=format&fit=crop" alt="Analysis" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=500&q=80&auto=format&fit=crop" alt="Engineers" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=500&q=80&auto=format&fit=crop" alt="Team Work" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1427751840561-9852520f8ce8?w=500&q=80&auto=format&fit=crop" alt="Presentation" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1557804506-669a67965ba0?w=500&q=80&auto=format&fit=crop" alt="Planning" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Beyçelik Gestamp Internship Prep:</strong> For my upcoming internship at Beyçelik Gestamp, an automotive supplier leader, I am studying industrial production line automation, data collection methods, and corporate database requirements.<br><br>
                    <strong>Business Process Analysis:</strong> I analyze internal automation and data flows, preparing theoretical and practical designs for database integrations and KPI reporting dashboards.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Beyçelik Gestamp</span> <span class="modal-tag">Industrial Automation</span> <span class="modal-tag">Data Analysis</span>
                    <span class="modal-tag">System Analysis</span> <span class="modal-tag">Corporate Prep</span>
                </div>
            `
        }
    },
    yetkinlik: {
        tr: {
            title: 'Teknoloji Yığını & Yetenekler', sub: '// Programlama · Veritabanı · Araçlar · Teknolojiler',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&q=80&auto=format&fit=crop" alt="Veri Yapıları" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=500&q=80&auto=format&fit=crop" alt="Kod Yazımı" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=500&q=80&auto=format&fit=crop" alt="Veri Grafikleri" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=500&q=80&auto=format&fit=crop" alt="Geliştirme" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=500&q=80&auto=format&fit=crop" alt="Kod Arayüzü" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1510915228340-29c85a43dcfe?w=500&q=80&auto=format&fit=crop" alt="Programcı" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Yazılım Dilleri & Kütüphaneler:</strong> Masaüstü ve backend geliştirmede aktif olarak kullandığım Python (PyQt5, SQLite entegrasyonu), web teknolojilerinde HTML5, CSS3, ES6+ JavaScript ve dinamik grafikler için WebGL mimarileri.<br><br>
                    <strong>Veri Tabanı & Sistem:</strong> İlişkisel veri tabanı tasarımı (RDBMS), SQLite sorgu optimizasyonu, veritabanı şema tasarımı, donanım simülasyonları için Tinkercad devre tasarımı araçları ve Git/GitHub ile versiyon kontrol yönetimi.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Python</span> <span class="modal-tag">SQLite</span> <span class="modal-tag">PyQt5</span>
                    <span class="modal-tag">HTML5/CSS3</span> <span class="modal-tag">JavaScript ES6</span> <span class="modal-tag">Git & GitHub</span>
                </div>
            `
        },
        en: {
            title: 'Tech Stack & Skills', sub: '// Programming · Database · Tools · Technologies',
            body: `
                <div class="modal-gallery">
                    <img src="https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=500&q=80&auto=format&fit=crop" alt="Data Structures" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=500&q=80&auto=format&fit=crop" alt="Coding" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=500&q=80&auto=format&fit=crop" alt="Data Charts" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=500&q=80&auto=format&fit=crop" alt="Development" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=500&q=80&auto=format&fit=crop" alt="Code Interface" class="gallery-trigger">
                    <img src="https://images.unsplash.com/photo-1510915228340-29c85a43dcfe?w=500&q=80&auto=format&fit=crop" alt="Programmer" class="gallery-trigger">
                </div>
                <div class="modal-text">
                    <strong>Software Languages & Libraries:</strong> Python (PyQt5, SQLite integration) actively used in desktop and backend development, web technologies HTML5, CSS3, ES6+ JavaScript, and WebGL architectures for dynamic graphics.<br><br>
                    <strong>Databases & Systems:</strong> Relational Database Design (RDBMS), SQLite query optimization, database schema design, Tinkercad circuit design tools for hardware simulation, and Git/GitHub version control.
                </div>
                <div class="modal-tag-list">
                    <span class="modal-tag">Python</span> <span class="modal-tag">SQLite</span> <span class="modal-tag">PyQt5</span>
                    <span class="modal-tag">HTML5/CSS3</span> <span class="modal-tag">JavaScript ES6</span> <span class="modal-tag">Git & GitHub</span>
                </div>
            `
        }
    }
};

const modal = document.getElementById('modal'); const modalTitle = document.getElementById('modalTitle');
const modalSub = document.getElementById('modalSub'); const modalBody = document.getElementById('modalBody');

function openModal(key) {
    const lang = document.body.classList.contains('lang-en') ? 'en' : 'tr';
    const d = modalData[key][lang]; if (!d) return;
    modalTitle.textContent = d.title; modalSub.textContent = d.sub; modalBody.innerHTML = d.body;
    modal.classList.add('active'); document.body.style.overflow = 'hidden';
    
    // Bind Lightbox triggers on new HTML elements
    bindLightboxTriggers();
}

function closeModal() { modal.classList.remove('active'); document.body.style.overflow = ''; }

if (modal) {
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ===================================================
   GÖRSEL GELİŞTİRMELER
=================================================== */

// 1. Preloader Fade-out
window.addEventListener('load', () => {
    const preloader = document.getElementById('preloader');
    if (preloader) {
        preloader.classList.add('fade-out');
        document.body.classList.remove('loading');
    }
    
    // Initialize three.js sphere after load
    initThreeSphere();
    // Start Clock & Counter
    startLiveClock();
    initVisitorCounter();
    // Initialize Theme toggle
    initThemeToggle();
    // Initialize Language Toggle
    initLangToggle();
    // Initialize skills bar loader
    initSkillsObserver();
    
    // Initialize lightbox
    initLightbox();
});

// 2. Scroll Reveal Observer
const revealElements = document.querySelectorAll('.reveal');
const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            revealObs.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.1,
    rootMargin: "0px 0px -40px 0px"
});
revealElements.forEach(el => revealObs.observe(el));

// 3. Typewriter Effect
const typewriterWord = document.getElementById('typewriter');
if (typewriterWord) {
    const phrases = {
        tr: ["Bilgisayar Mühendisliği okuyorum · 2. Sınıf"],
        en: ["Studying Computer Engineering · Sophomore"]
    };
    let phraseIdx = 0;
    let charIdx = 0;
    let isDeleting = false;
    let delay = 100;

    function type() {
        const lang = document.body.classList.contains('lang-en') ? 'en' : 'tr';
        const currentPhrase = phrases[lang][phraseIdx];
        if (isDeleting) {
            typewriterWord.textContent = currentPhrase.substring(0, charIdx - 1);
            charIdx--;
            delay = 40;
        } else {
            typewriterWord.textContent = currentPhrase.substring(0, charIdx + 1);
            charIdx++;
            delay = 80;
        }

        if (!isDeleting && charIdx === currentPhrase.length) {
            if (phrases[lang].length === 1) {
                // If it changes language dynamically, we must keep checking
                setTimeout(type, 200);
                return;
            }
            isDeleting = true;
            delay = 2000;
        } else if (isDeleting && charIdx === 0) {
            isDeleting = false;
            phraseIdx = (phraseIdx + 1) % phrases[lang].length;
            delay = 500;
        }

        setTimeout(type, delay);
    }
    setTimeout(type, 1500);
}

// Sidebar Toggle Logic
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('sidebarToggle');
    const overlay = document.getElementById('sidebarOverlay');
    
    if (!sidebar || !toggle || !overlay) return;
    
    const isActive = sidebar.classList.toggle('active');
    toggle.classList.toggle('active');
    overlay.classList.toggle('active');
    
    if (isActive) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

// Escape key listener for modal and sidebar
document.addEventListener('keydown', e => { 
    if (e.key === 'Escape') {
        const sidebar = document.getElementById('sidebar');
        if (sidebar && sidebar.classList.contains('active')) {
            toggleSidebar();
        } else {
            closeModal();
        }
    } 
});

// Custom cursor events
if (window.matchMedia('(pointer: fine)').matches) {
    const dot = document.createElement('div');
    dot.className = 'custom-cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'custom-cursor-ring';
    document.body.appendChild(dot);
    document.body.appendChild(ring);

    let mouseX = 0, mouseY = 0;
    let ringX = 0, ringY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.left = mouseX + 'px';
        dot.style.top = mouseY + 'px';
    });

    function updateRing() {
        const xp = 0.15;
        ringX += (mouseX - ringX) * xp;
        ringY += (mouseY - ringY) * xp;
        ring.style.left = ringX + 'px';
        ring.style.top = ringY + 'px';
        requestAnimationFrame(updateRing);
    }
    updateRing();

    document.addEventListener('mouseover', (e) => {
        const target = e.target.closest('a, button, .card, .close-btn, .badge, .sidebar-toggle, .sidebar-item, .perfume-item img, .modal-gallery img, .theme-toggle, .lightbox-close, .lightbox-nav');
        if (target) {
            document.body.classList.add('cursor-hover');
        } else {
            document.body.classList.remove('cursor-hover');
        }
    });

    document.addEventListener('mousedown', () => {
        document.body.classList.add('cursor-active');
    });
    document.addEventListener('mouseup', () => {
        document.body.classList.remove('cursor-active');
    });
}

// Mouse Drag Trail (Yıldız Kayması)
let isDragActive = false;
let lastDragX = 0;
let lastDragY = 0;

document.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    isDragActive = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    createTrailSparkle(e.clientX, e.clientY);
});

document.addEventListener('mouseup', () => { isDragActive = false; });
document.addEventListener('mouseleave', () => { isDragActive = false; });
window.addEventListener('blur', () => { isDragActive = false; });

document.addEventListener('mousemove', (e) => {
    if (!isDragActive) return;
    
    const currX = e.clientX;
    const currY = e.clientY;
    const dx = currX - lastDragX;
    const dy = currY - lastDragY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    if (dist > 3) {
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        const line = document.createElement('div');
        line.className = 'mouse-trail-line';
        line.style.left = lastDragX + 'px';
        line.style.top = lastDragY + 'px';
        line.style.width = dist + 'px';
        line.style.transform = `rotate(${angle}deg)`;
        document.body.appendChild(line);
        setTimeout(() => line.remove(), 800);
        
        createTrailSparkle(currX, currY);
        
        lastDragX = currX;
        lastDragY = currY;
    }
});

function createTrailSparkle(x, y) {
    const sparkle = document.createElement('div');
    sparkle.className = 'trail-sparkle';
    sparkle.style.left = x + 'px';
    sparkle.style.top = y + 'px';
    const size = Math.random() * 5 + 3;
    sparkle.style.width = size + 'px';
    sparkle.style.height = size + 'px';
    const tx = (Math.random() - 0.5) * 40;
    const ty = (Math.random() - 0.5) * 40;
    sparkle.style.setProperty('--tx', tx + 'px');
    sparkle.style.setProperty('--ty', ty + 'px');
    document.body.appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 800);
}

/* ===================================================
   UPGRADED ADVANCED FEATURES (NEW)
=================================================== */

// 1. Three.js Interactive 3D Sphere
function initThreeSphere() {
    const container = document.getElementById('webgl-hero-container');
    if (!container || typeof THREE === 'undefined') return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.z = 12;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Particles configuration
    const count = 1800;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cBlue = new THREE.Color('#4fc3f7');
    const cGreen = new THREE.Color('#00e5a0');
    const cCrimson = new THREE.Color('#ff4d4d');

    for (let i = 0; i < count; i++) {
        // Spherical coordinates
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = 4.5 + (Math.random() - 0.5) * 1.2;

        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);

        const mixVal = Math.random();
        const activeColor = new THREE.Color();
        if (document.body.classList.contains('dark-mode')) {
            activeColor.copy(cCrimson).lerp(cGreen, mixVal);
        } else {
            activeColor.copy(cBlue).lerp(cGreen, mixVal);
        }

        colors[i * 3] = activeColor.r;
        colors[i * 3 + 1] = activeColor.g;
        colors[i * 3 + 2] = activeColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Particle texture
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 16; pCanvas.height = 16;
    const pCtx = pCanvas.getContext('2d');
    const grad = pCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    pCtx.fillStyle = grad; pCtx.fillRect(0, 0, 16, 16);
    const texture = new THREE.CanvasTexture(pCanvas);

    const material = new THREE.PointsMaterial({
        size: 0.16,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        map: texture,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Mouse movement
    let mouseX = 0, mouseY = 0;
    let targetX = 0, targetY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX - window.innerWidth / 2) / 100;
        mouseY = (e.clientY - window.innerHeight / 2) / 100;
    });

    const clock = new THREE.Clock();

    function renderLoop() {
        requestAnimationFrame(renderLoop);
        const elapsed = clock.getElapsedTime();

        particles.rotation.y = elapsed * 0.08;
        particles.rotation.x = elapsed * 0.04;

        targetX += (mouseX - targetX) * 0.05;
        targetY += (mouseY - targetY) * 0.05;

        particles.rotation.y += targetX * 0.15;
        particles.rotation.x += targetY * 0.15;

        // Dynamic theme colors
        const activeColors = geometry.attributes.color.array;
        const color1 = document.body.classList.contains('dark-mode') ? cCrimson : cBlue;
        const color2 = cGreen;

        for (let i = 0; i < count; i++) {
            const mixVal = Math.random();
            const tempC = new THREE.Color().copy(color1).lerp(color2, mixVal);
            activeColors[i * 3] += (tempC.r - activeColors[i * 3]) * 0.02;
            activeColors[i * 3 + 1] += (tempC.g - activeColors[i * 3 + 1]) * 0.02;
            activeColors[i * 3 + 2] += (tempC.b - activeColors[i * 3 + 2]) * 0.02;
        }
        geometry.attributes.color.needsUpdate = true;

        renderer.render(scene, camera);
    }
    renderLoop();

    window.addEventListener('resize', () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });
}

// 2. Lightbox Image Viewer
let lightboxImages = [];
let activeImgIndex = 0;

function initLightbox() {
    const overlay = document.getElementById('lightbox');
    const closeBtn = document.getElementById('lightboxClose');
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');
    
    if (!overlay || !closeBtn) return;

    closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', showPrevImage);
    if (nextBtn) nextBtn.addEventListener('click', showNextImage);
    
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
        if (!overlay.classList.contains('active')) return;
        if (e.key === 'ArrowLeft') showPrevImage();
        if (e.key === 'ArrowRight') showNextImage();
        if (e.key === 'Escape') closeLightbox();
    });
}

function bindLightboxTriggers() {
    // Select all images inside modals that should trigger lightbox
    const imgs = document.querySelectorAll('#modalBody img.gallery-trigger');
    lightboxImages = Array.from(imgs);
    
    imgs.forEach((img, idx) => {
        img.addEventListener('click', () => {
            activeImgIndex = idx;
            openLightbox(img.src, img.alt || 'Görsel Detayı');
        });
    });
}

function openLightbox(src, alt) {
    const overlay = document.getElementById('lightbox');
    const img = document.getElementById('lightboxImg');
    const caption = document.getElementById('lightboxCaption');
    
    if (!overlay || !img || !caption) return;
    
    img.src = src;
    caption.textContent = alt;
    overlay.classList.add('active');
    
    // Temporarily hide cursor dot to avoid visual conflict, or keep it.
}

function closeLightbox() {
    const overlay = document.getElementById('lightbox');
    if (overlay) overlay.classList.remove('active');
}

function showNextImage() {
    if (lightboxImages.length <= 1) return;
    activeImgIndex = (activeImgIndex + 1) % lightboxImages.length;
    const nextImg = lightboxImages[activeImgIndex];
    const img = document.getElementById('lightboxImg');
    const caption = document.getElementById('lightboxCaption');
    if (img && caption && nextImg) {
        img.src = nextImg.src;
        caption.textContent = nextImg.alt || 'Görsel Detayı';
    }
}

function showPrevImage() {
    if (lightboxImages.length <= 1) return;
    activeImgIndex = (activeImgIndex - 1 + lightboxImages.length) % lightboxImages.length;
    const prevImg = lightboxImages[activeImgIndex];
    const img = document.getElementById('lightboxImg');
    const caption = document.getElementById('lightboxCaption');
    if (img && caption && prevImg) {
        img.src = prevImg.src;
        caption.textContent = prevImg.alt || 'Görsel Detayı';
    }
}

// 3. Dynamic Skills Progress Bar Fill
function initSkillsObserver() {
    const fillBars = document.querySelectorAll('.skill-bar-fill');
    if (fillBars.length === 0) return;
    
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const percent = entry.target.getAttribute('data-percent');
                entry.target.style.width = percent + '%';
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    
    fillBars.forEach(bar => obs.observe(bar));
}

// 4. Live Clock & Visitor Counter
function startLiveClock() {
    const timeEl = document.getElementById('live-time');
    if (!timeEl) return;
    
    const updateTime = () => {
        const now = new Date();
        const options = { 
            timeZone: 'Europe/Istanbul', 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit', 
            hour12: false 
        };
        const timeStr = new Intl.DateTimeFormat('tr-TR', options).format(now);
        timeEl.textContent = timeStr + ' (TR)';
    };
    updateTime();
    setInterval(updateTime, 1000);
}

function initVisitorCounter() {
    const countEl = document.getElementById('visitor-count');
    if (!countEl) return;
    
    let count = localStorage.getItem('site_visitors');
    if (!count) {
        count = Math.floor(Math.random() * 150) + 215;
    }
    
    count = parseInt(count) + 1;
    localStorage.setItem('site_visitors', count);
    
    countEl.textContent = count;
}

// 5. Contact Form Validation and Submission
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const submitBtn = contactForm.querySelector('.submit-btn');
        const originalText = submitBtn.innerHTML;
        
        // Show loading state
        submitBtn.innerHTML = 'Gönderiliyor...';
        submitBtn.disabled = true;
        
        // Get form values
        const name = document.getElementById('formName').value;
        const email = document.getElementById('formEmail').value;
        const message = document.getElementById('formMessage').value;
        
        // Simulate Formspree AJAX request (so it works immediately and locally)
        // Feel free to replace the URL with your action link: https://formspree.io/f/your_key
        const formAction = contactForm.getAttribute('action') || '#';
        
        setTimeout(() => {
            submitBtn.innerHTML = '✔ Gönderildi!';
            submitBtn.style.background = 'linear-gradient(135deg, #00e5a0, #20bf6b)';
            
            // Show alert feedback
            alert(`Teşekkürler ${name}! Mesajın başarıyla simüle edildi. Formspree/EmailJS entegrasyonu hazırdır.`);
            
            // Reset form
            contactForm.reset();
            
            setTimeout(() => {
                submitBtn.innerHTML = originalText;
                submitBtn.style.background = '';
                submitBtn.disabled = false;
            }, 3000);
        }, 1500);
    });
}


// 6. Language Toggle Widget
function initLangToggle() {
    const langBtn = document.getElementById('langToggleBtn');
    if (!langBtn) return;
    
    // Load language preference
    const savedLang = localStorage.getItem('lang');
    if (savedLang === 'en') {
        document.body.classList.remove('lang-tr');
        document.body.classList.add('lang-en');
        langBtn.textContent = 'TR';
        updatePlaceholders(true);
    } else {
        document.body.classList.remove('lang-en');
        document.body.classList.add('lang-tr');
        langBtn.textContent = 'EN';
        updatePlaceholders(false);
    }
    
    langBtn.addEventListener('click', () => {
        const isEn = document.body.classList.contains('lang-en');
        if (isEn) {
            document.body.classList.remove('lang-en');
            document.body.classList.add('lang-tr');
            langBtn.textContent = 'EN';
            localStorage.setItem('lang', 'tr');
            updatePlaceholders(false);
        } else {
            document.body.classList.remove('lang-tr');
            document.body.classList.add('lang-en');
            langBtn.textContent = 'TR';
            localStorage.setItem('lang', 'en');
            updatePlaceholders(true);
        }
    });
}

function updatePlaceholders(isEn) {
    const nameInput = document.getElementById('formName');
    const emailInput = document.getElementById('formEmail');
    const msgInput = document.getElementById('formMessage');
    const submitBtnSpan = document.querySelector('.submit-btn span');
    
    if (nameInput) nameInput.placeholder = isEn ? 'Your Name' : 'Berat Yusuf';
    if (emailInput) emailInput.placeholder = isEn ? 'ornek@gmail.com' : 'ornek@gmail.com';
    if (msgInput) msgInput.placeholder = isEn ? 'Type your message here...' : 'Mesajınızı buraya yazın...';
}
