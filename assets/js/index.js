!(function () {
  function t(n, t, e) {
    let i = new Date(Date.now() + 864e5 * e).toUTCString();
    document.cookie = `${n}=${t}; expires=${i}; path=/`;
  }
  
  function e(n) {
    let t = document.cookie.split("; ").reduce((n, t) => {
      let [e, i] = t.split("=");
      return ((n[e] = i), n);
    }, {});
    return t[n];
  }
  
  function i(n) {
    let e = $(".ri-sun-line"),
      i = $(".ri-moon-clear-line");
    "light" === n
      ? ($("html").removeClass("dark").addClass("light"),
        i.slideUp(300, function () {
          e.slideDown(300);
        }),
        t("theme", "light", 365))
      : ($("html").removeClass("light").addClass("dark"),
        e.slideUp(300, function () {
          i.slideDown(300);
        }),
        t("theme", "dark", 365));
  }
  
  let h = e("theme");
  let initialized = false;
  let bInstance = null; // pickup lines animation instance
  let currentProfileConfig = null; // Cấu hình profile được lưu trữ động

  class p {
    constructor(n) {
      this.element = $(n);
      this.TimeNows();
      setInterval(() => this.TimeNows(), 1e3);
    }
    TimeNows() {
      let n = new Date(),
        t = n.getHours().toString().padStart(2, "0"),
        e = n.getMinutes().toString().padStart(2, "0"),
        i = n.getSeconds().toString().padStart(2, "0");
      this.element.text(`${t}:${e}:${i}`);
    }
  }

  function initAndRender(config) {
    currentProfileConfig = config;
    // 1. Cập nhật DOM chính
    document.title = config.title;
    $('meta[property="og:title"]').attr('content', config.meta_title);
    $('meta[name="description"]').attr('content', config.meta_description);
    $('#loader-name').text(config.author_name);
    $('#profile-avatar').attr('src', config.avatar_url);
    $('#profile-name').html(`${config.author_name} <img class="blue-tick ml-2" src="./assets/img/icon/tick.png">`);
    $('#profile-slogan').html(config.slogan);
    $('#profile-location').text(config.location);
    $('#profile-github').attr('href', config.github_url);
    $('#bio-subtitle').html(config.bio_subtitle);

    // Render Bio Paragraphs
    $('#bio-paragraphs').empty();
    config.bio_paragraphs.forEach(paragraph => {
      $('#bio-paragraphs').append(`<p>${paragraph}</p>`);
    });

    // Render Payments
    $('#payments-list').empty();
    config.payments.forEach(pay => {
      $('#payments-list').append(`
        <a class="group relative text-sm leading-normal no-underline hover:bg-transparent">
            <div class="relative flex flex-row items-center gap-x-4 px-2 py-1.5 transition-all">
                <div class="absolute -inset-0 z-10 rounded-lg border border-border bg-muted opacity-0 transition-all group-hover:opacity-50"></div>
                <img src="${pay.bank_icon}" class="z-20 h-10 w-10 rounded-lg bg-muted p-2" alt="${pay.bank_name}">
                <div class="z-20 flex flex-col">
                    <div class="font-medium">
                        ${pay.owner_name} <i data-ws-copy="${pay.owner_name}" class="ri-file-copy-line text-muted-foreground cursor-pointer"></i>
                    </div>
                    <div class="font-normal text-muted-foreground">
                        ${pay.account_number} <i data-ws-copy="${pay.account_number}" class="ri-file-copy-line cursor-pointer"></i>
                    </div>
                </div>
            </div>
        </a>
      `);
    });

    // Render Picture Gallery
    $('#pictures-list').empty();
    config.pictures.forEach(pic => {
      $('#pictures-list').append(`
        <a class="group overflow-hidden relative flex flex-col gap-y-3 rounded-2xl border border-border bg-primary-foreground transition-all hover:border-foreground/25 hover:shadow-sm" data-fancybox="gallery" data-src="${pic}">
            <img src="${pic}" alt="Img" class="absolute top-0 h-full w-full object-cover">
            <div class="z-10 flex flex-col gap-y-0.5 px-5 pb-4 pt-24">
                <h2 class="text-lg font-medium">&ensp;</h2>
                <p class="text-muted-foreground">&ensp;</p>
            </div>
        </a>
      `);
    });

    // Gắn lại Fancybox nếu có
    if ($("[data-fancybox]").length && typeof Fancybox !== 'undefined') {
      Fancybox.unbind("[data-fancybox]");
      Fancybox.bind("[data-fancybox]", {});
    }

    // 2. Lockscreen Update or Insertion
    if ($(".td-lock-screen").length > 0) {
      // Cập nhật các thông số đã có trên màn hình chờ
      $(".td-lock-screen .logo-ws").attr("src", config.lockscreen_logo);
      $(".td-lock-screen .web-title").text(config.lockscreen_title);
      
      const pcVidSource = $(".td-lock-screen video.pc source");
      const mbVidSource = $(".td-lock-screen video.mobile source");
      
      // Update videos if different
      if (pcVidSource.length > 0 && pcVidSource.attr("src") !== config.pc_video) {
        pcVidSource.attr("src", config.pc_video);
        const videoPc = $(".td-lock-screen video.pc")[0];
        if (videoPc) {
          try {
            videoPc.load();
          } catch (err) {
            console.error("Lỗi khi tải lại video PC:", err);
          }
        }
      }
      if (mbVidSource.length > 0 && mbVidSource.attr("src") !== config.mobile_video) {
        mbVidSource.attr("src", config.mobile_video);
        const videoMobile = $(".td-lock-screen video.mobile")[0];
        if (videoMobile) {
          try {
            videoMobile.load();
          } catch (err) {
            console.error("Lỗi khi tải lại video Mobile:", err);
          }
        }
      }

      if (bInstance) {
        bInstance.descriptions = config.pickup_lines;
      }
    } else {
      // Dựng màn hình chờ nếu chưa tồn tại
      function c() {
        let n = Math.floor(100 * Math.random()),
          t = Math.floor(100 * Math.random()),
          e = ["+", "-", "*", "/"],
          i = e[Math.floor(Math.random() * e.length)],
          h;
        switch (i) {
          case "+": h = n + t; break;
          case "-": h = n - t; break;
          case "*": h = n * t; break;
          case "/": h = 0 !== t ? (n / t).toFixed(2) : n;
        }
        let o = h < 10 ? "0" + h : h;
        return `${n < 10 ? "0" + n : n}.${t < 10 ? "0" + t : t}.${o}`;
      }

      $("body").append(
        `<div id="fui-toast"></div><div class="td-lock-screen"><section class="td-welcome"><div class="medias"><video class="pc item_video" autoplay loop muted playsinline><source src="${config.pc_video}?v=${c()}" type="video/mp4"></video><video class="mobile item_video" autoplay loop muted playsinline><source src="${config.mobile_video}?v=${c()}" type="video/mp4"></video><div class="date"></div></div><div class="infos"><div class="logo-web-title"><img class="logo-ws" src="${config.lockscreen_logo}" alt="${config.lockscreen_title}">
        <span class="web-title">${config.lockscreen_title}</span></div><span class="web_desc"></span><div><i class="ri-arrow-down-line close-lockscreen"></i></div></div></section></div>`,
      );

      bInstance = new (class n {
        constructor(n) {
          this.descriptions = n;
          this.element = $(".web_desc");
          this.Description();
        }
        Description() {
          let n = this.descriptions[Math.floor(Math.random() * this.descriptions.length)];
          this.element.fadeOut(500, () => {
            this.element.html(n).fadeIn(500);
          });
        }
      })(config.pickup_lines);

      setInterval(() => bInstance.Description(), 7e3);

      $(".td-lock-screen").click(function () {
        $(".td-welcome").slideUp("slow");
        $(".td-lock-screen")
          .animate({ opacity: 0 }, "slow")
          .css("pointer-events", "none");
      });

      $(document).on("swiperight", function () {
        $(".td-welcome").slideDown("slow");
        $(".td-lock-screen")
          .animate({ opacity: 1 }, "fast")
          .css("pointer-events", "auto");
      });

      $(document).on("swipeleft", function () {
        $(".td-welcome").slideUp("slow");
        $(".td-lock-screen")
          .animate({ opacity: 0 }, "slow")
          .css("pointer-events", "none");
      });

      $(document).on("visibilitychange", function () {
        document.hidden ||
          setTimeout(function () {
            var n = $(window).scrollTop(),
              t = $(window).height(),
              e = $(document).height();
            0 === n &&
              ($(".td-welcome").slideDown("slow"),
              $(".td-lock-screen")
                .animate({ opacity: 1 }, "fast")
                .css("pointer-events", "auto"));
            100 == (n / (e - t)) * 100 &&
              ($(".td-welcome").slideUp("slow"),
              $(".td-lock-screen")
                .animate({ opacity: 0 }, "slow")
                .css("pointer-events", "none"));
          }, 200);
      });

      new p(".date");
    }

    // Chạy các thiết lập sự kiện hệ thống 1 lần duy nhất
    if (!initialized) {
      initialized = true;
      runInitializationOnce();
    }
  }

  function runInitializationOnce() {
    "light" === h ? i("light") : i("dark");
    
    $("body").on("click", ".change-theme", function () {
      let n = $("html").hasClass("dark");
      i(n ? "light" : "dark");
    });
    
    "close" === e("toast") && $("#toast-prompt").hide();
    
    $("body").on("click", ".close-btn", function () {
      $("#toast-prompt").slideUp("fast", function () {
        let n = new Date(Date.now() + 6e5).toUTCString();
        document.cookie = `toast=close; expires=${n}; path=/`;
      });
      FuiToast.success("Không hiển thị lại trong 10 phút.");
    });
    
    $("body").on("click", ".confirm-btn", function () {
      let currentSongIndex = -1;
      let activeAudio = null;

      function playNextSong() {
          if (!currentProfileConfig || !currentProfileConfig.musics || currentProfileConfig.musics.length === 0) {
              FuiToast.error("Danh sách nhạc trống! Vui lòng thêm bài hát trong trang quản trị.");
              return;
          }

          // Chọn một bài hát ngẫu nhiên
          let nextIndex = Math.floor(Math.random() * currentProfileConfig.musics.length);
          if (currentProfileConfig.musics.length > 1 && nextIndex === currentSongIndex) {
              nextIndex = (nextIndex + 1) % currentProfileConfig.musics.length;
          }
          currentSongIndex = nextIndex;
          const song = currentProfileConfig.musics[currentSongIndex];

          if (activeAudio) {
              activeAudio.pause();
          }

          if (!song.url) {
              FuiToast.error(`Bài hát "${song.title}" chưa có đường dẫn nhạc!`);
              setTimeout(playNextSong, 2000);
              return;
          }

          activeAudio = new Audio(song.url);
          
          let playPromise = new Promise((resolve, reject) => {
              activeAudio.play()
                  .then(() => {
                      resolve(song);
                  })
                  .catch((err) => {
                      console.error("Lỗi phát bài hát:", err);
                      reject("Lỗi khi tải bài hát này.");
                  });
              
              activeAudio.addEventListener("ended", function () {
                  playNextSong();
              });
          });

          FuiToast.promise(
              playPromise,
              {
                  loading: "Đang tải: " + song.title + "...",
                  success: "Đang phát: " + song.title + " - " + song.author,
                  error: "Lỗi phát bài hát!"
              },
              { isClose: true }
          );
      }

      playNextSong();
      $("#toast-prompt").slideUp("fast");
    });

    let o = 0;
    let a = (n, t) => Math.floor(Math.random() * (t - n + 1)) + n,
      s = (n) => {
        n.style.setProperty("--star-left", `${a(-10, 100)}%`);
        n.style.setProperty("--star-top", `${a(-40, 80)}%`);
        n.style.animation = "none";
        n.offsetHeight;
        n.style.animation = "";
      };

    for (let r of document.getElementsByClassName("magic-star")) {
      setTimeout(
        () => {
          s(r);
          setInterval(() => s(r), 1e3);
        },
        o++ * (1e3 / 3),
      );
    }

    let l = document.getElementById("croll-to-top"),
      g = l.querySelector(".text"),
      m = l.querySelector("i");

    0 === window.scrollY && (l.style.display = "none");
    window.addEventListener("scroll", function () {
      let n = window.scrollY,
        t = document.documentElement.scrollHeight,
        e = window.innerHeight,
        i = 0;
      t > e && (i = (n / (t - e)) * 100);
      g.textContent = Math.round(i);
      n > 0 ? (l.style.display = "block") : (l.style.display = "none");
    });

    l.addEventListener("mouseenter", function () {
      g.style.display = "none";
      m.style.display = "inline-block";
    });

    l.addEventListener("mouseleave", function () {
      g.style.display = "inline-block";
      m.style.display = "none";
    });

    l.addEventListener("click", function () {
      $("html, body").animate({ scrollTop: 0 }, "fast");
    });

    $(document).on({
      contextmenu: function (n) {
        console.log("ctx menu button:", n.which);
        n.preventDefault();
      },
    });

    var d = 0,
      u = [
        "#ff6651",
        "#42a5f5",
        "#66bb6a",
        "#ab47bc",
        "#ffa726",
        "#ec407a",
        "#26c6da",
        "#78909c",
        "#ffca28",
        "#5c6bc0",
        "#8d6e63",
        "#26a69a",
      ];

    jQuery(document).ready(function (n) {
      n("body").click(function (t) {
        var e = [
            "♥️ Năm mới vui vẻ",
            "❤️ Cung hỉ phát tài",
            "💛 Tiền vô như nước",
            "💚 Vợ đẹp con ngoan",
            "💙 Tài lộc vào nhà",
            "💜 Phúc thọ vô biên",
            "🖤 Sống khoẻ đón xuân",
            "💖 Phú quý cát tường",
            "💝 Đắc lộc toàn gia",
            "💙 Hạnh phúc mênh mang",
            "❤️ Vạn sự thành công",
            "💚 Mã đáo thành công",
            "💙 Tiền vô tỷ tỷ",
            "💜 Tài vạn công danh",
            "💛 Hạnh phúc gia an",
            "💖 Sức khoẻ như voi",
            "💛 Thông minh vượt trội",
            "💖 Phúc lộc trong tay",
            "💚 Gia chủ phát tài",
            "💚 Vạn sự như ý",
            "💚 Túi tiền nặng ký ",
            "🖤 Làm ăn phát đạt",
            "💛 Vàng bạc cao sang",
            "💙 Sức khỏe an nhàn",
            "💜 Công danh hết ý",
            "🖤 Cung hỷ cung hỷ",
            "💝 Hạnh phúc triền miên",
            "🖤 Sung sướng như tiên",
          ],
          i = n("<span style='font-family:sans-serif;'>").text(e[d]),
          h = u[Math.floor(Math.random() * u.length)];
        d = (d + 1) % e.length;
        var o = t.pageX,
          a = t.pageY;
        i.css({
          "z-index": Math.floor(9990001 * Math.random()) + 9999,
          top: a - 20,
          left: o,
          position: "absolute",
          "font-weight": "bold",
          color: h,
        });
        n("body").append(i);
        i.animate({ top: a - 180, opacity: 0 }, 1500, function () {
          i.remove();
        });
      });
    });

    function y() {
      $.ajax({
        url: "https://api.thanhdieu.com/cham-ngon",
        type: "get",
        dataType: "json",
        success: function (n) {
          $("#cham-ngon").fadeOut(300, function () {
            $(this).text(n.msg).fadeIn(300);
          });
        },
        error: function (n, t, e) {
          console.error("Error: " + e);
        },
      });
    }

    new p("#real-time");
    y();

    let f = new (class n {
      constructor(n) {
        this.element = n;
      }
      MessageRmd() {
        let n = new Date().getHours(),
          t;
        return (t =
          n >= 3 && n <= 10
            ? [
                "Chúc các bạn có một buổi sáng vui vẻ, và may mắn 😇",
                "Sáng nay thật đẹp, hãy bắt đầu một ngày mới tràn đầy năng lượng nhé! ☀️",
                "Chào buổi sáng, đừng quên ăn sáng để có năng lượng cho cả ngày!",
                "Khi ông Mặt trời thức dậy, mẹ lên rẫy, em đến trường rồi mà sao mày vẫn còn ngủ hả, dậy mà đón lấy ánh nắng tích cực, khởi đầu ngày mới tràn đầy năng lượng đi.",
              ]
            : n >= 11 && n <= 15
              ? [
                  "Buổi trưa này, đừng quên ăn uống đầy đủ đấy nhé 🤤",
                  "Trưa nay hơi nóng, nếu có cần mua gì thì nhắn anh mua giúp cho nhé 🌤️",
                  "Chúc bạn có một buổi nghỉ trưa tràn đầy sức khoẻ!",
                ]
              : n >= 16 && n <= 18
                ? [
                    "Chúc bạn có một buổi chiều thư giãn sau những giờ làm việc căng thẳng.",
                    "Chúc buổi chiều tràn đầy năng lượng tích cực, để tối nay có thể cày phim thả ga!",
                    "Cả ngày hôm nay tôi không thể ngừng nghĩ về bạn chúc bạn một buổi chiều vui vẻ! 🌅",
                  ]
                : n >= 19 && n <= 21
                  ? [
                      "Chúc các bạn có một buổi tối tràn đầy hạnh phúc!",
                      "Buổi tối là lúc để thư giãn và tận hưởng cuộc sống 🌙",
                      "Chào buổi tối, đừng quên dành thời gian cho gia đình nhé ❤️",
                    ]
                  : [
                      "Onichan~ sao giờ này chưa ngủ nữa ୧(๑•̀⌄•́๑)☉",
                      "Khuya rồi, hãy đi ngủ để mơ những giấc mơ thật đẹp nhé 🌌",
                      "Đêm muộn thế này, đừng quên chăm sóc sức khỏe nha 🌙",
                    ])[Math.floor(Math.random() * t.length)];
      }
    })($("#waiting-loader"));

    setTimeout(() => {
      let n = f.MessageRmd();
      $("#waiting-loader").text(n);
    }, 111);
    
    setInterval(y, 5321);

    let v = $("#loading-percentage"),
      w;
    w = setInterval(function () {
      var n = $(".pace-progress");
      if (n.length) {
        var t = n.attr("data-progress-text");
        if (t !== v.text()) {
          v.text(t);
          var e = parseInt(t);
          n.css("transform", "translate3d(" + e + "%, 0px, 0px)");
          if ("100%" === t) {
            $(".pace-active").animate({ top: "-100px" }, "slow", function () {
              $(this).hide();
            });
            if ($("#loading-box").is(":visible")) {
              x();
              WsLoaded = !0;
              $(".td-loading-v2").fadeOut("slow");
              $("#loading-box").fadeOut("slow");
            } else {
              $(".td-loading-v2").fadeOut("slow");
            }
            clearInterval(w);
          }
        }
      }
    }, 100);

    let k = {
      endLoading() {
        x();
        $(".td-loading-v2").fadeOut("slow");
        $("#loading-box").fadeOut("slow");
        WsLoaded = !0;
      },
      initLoading() {
        document.body.style.overflow = "";
        $("#loading-box").removeClass("loaded");
      },
    };

    function x() {
      $("body").removeClass("loading");
    }

    $(window).on("load", () => {
      k.endLoading();
    });
    $(document).on("pjax:send", () => {
      k.initLoading();
    });
    $(document).on("pjax:complete", () => {
      k.endLoading();
    });

    console.log(
      "%c My Github %c https://github.com/WusThanhDieu",
      "color:#fff;background:linear-gradient(90deg,#448bff,#44e9ff);padding:5px 0;",
      "color:#000;background:linear-gradient(90deg,#44e9ff,#ffffff);padding:5px 10px 5px 0px;",
    );

    var _,
      C,
      T = new Image();

    function E(n, t, e, i, h) {
      this.x = n;
      this.y = t;
      this.s = e;
      this.r = i;
      this.fn = h;
    }

    def_fn_x = q("fnx");
    def_fn_y = q("fny");
    def_fn_r = q("fnr");

    function q(n) {
      var t, e;
      switch (n) {
        case "x":
          t = Math.random() * window.innerWidth;
          break;
        case "y":
          t = Math.random() * window.innerHeight;
          break;
        case "s":
          t = Math.random();
          break;
        case "r":
          t = 6 * Math.random();
          break;
        case "fnx":
          e = -0.5 + 1 * Math.random();
          t = function (n, t) {
            return n + 0.5 * e - 1.7;
          };
          break;
        case "fny":
          e = 1.5 + 0.7 * Math.random();
          t = function (n, t) {
            return t + e;
          };
          break;
        case "fnr":
          e = 0.03 * Math.random();
          t = function (n) {
            return n + e;
          };
      }
      return t;
    }

    function S() {
      requestAnimationFrame =
        window.requestAnimationFrame ||
        window.mozRequestAnimationFrame ||
        window.webkitRequestAnimationFrame ||
        window.msRequestAnimationFrame ||
        window.oRequestAnimationFrame;
      var n,
        t,
        e,
        i,
        h,
        c,
        o,
        a,
        s = document.createElement("canvas");
      C = !0;
      s.height = window.innerHeight;
      s.width = window.innerWidth;
      s.setAttribute(
        "style",
        "position: fixed;left: 0;top: 0;pointer-events: none;z-index: 8888;",
      );
      s.setAttribute("id", "canvas_sakura");
      document.getElementsByTagName("body")[0].appendChild(s);
      a = s.getContext("2d");
      for (var r = new SakuraList(), l = 0; l < 10; l++) {
        t = q("x");
        e = q("y");
        h = q("r");
        i = q("s");
        c = q("fnx");
        o = q("fny");
        randomFnR = q("fnr");
        n = new E(t, e, i, h, { x: c, y: o, r: randomFnR });
        n.draw(a);
        r.push(n);
      }
      _ = requestAnimationFrame(function () {
        a.clearRect(0, 0, s.width, s.height);
        r.update();
        r.draw(a);
        _ = requestAnimationFrame(arguments.callee);
      });
    }

    sakura = "//i.ibb.co/CpF2yzvf/thanhdieu.png";
    leaf = "//i.ibb.co/CpF2yzvf/thanhdieu.png";
    maple = "//i.ibb.co/CpF2yzvf/thanhdieu.png";
    T.src = maple;

    E.prototype.draw = function (n) {
      n.save();
      n.translate(this.x, this.y);
      n.rotate(this.r);
      n.drawImage(T, 0, 0, 30 * this.s, 30 * this.s);
      n.restore();
    };

    E.prototype.update = function () {
      this.x = this.fn.x(this.x, this.y);
      this.y = this.fn.y(this.y, this.y);
      this.r = this.fn.r(this.r);
      if (
        this.x > window.innerWidth ||
        this.x < 0 ||
        this.y > window.innerHeight ||
        this.y < 0
      ) {
        this.r = q("fnr");
        if (Math.random() > 0.4) {
          this.x = q("x");
          this.y = 0;
          this.s = q("s");
          this.r = q("r");
        } else {
          this.x = window.innerWidth;
          this.y = q("y");
          this.s = q("s");
          this.r = q("r");
        }
      }
    };

    SakuraList = function () {
      this.list = [];
    };
    SakuraList.prototype.push = function (n) {
      this.list.push(n);
    };
    SakuraList.prototype.update = function () {
      for (var n = 0, t = this.list.length; n < t; n++) this.list[n].update();
    };
    SakuraList.prototype.draw = function (n) {
      for (var t = 0, e = this.list.length; t < e; t++) this.list[t].draw(n);
    };

    T.onload = function () {
      S();
    };

    $("body").on("click", "[data-ws-copy]", function (n) {
      n.preventDefault();
      var t = $(this).data("ws-copy");
      if (navigator.clipboard) {
        navigator.clipboard.writeText(t).then(
          function () {
            FuiToast.success("Đã sao chép vào bộ nhớ tạm!");
          },
          function (n) {
            FuiToast.error("Sao chép thất bại: " + n);
          },
        );
      } else {
        var e = $("<textarea>").val(t).appendTo("body").select();
        try {
          document.execCommand("copy");
          FuiToast.success("Đã sao chép vào bộ nhớ tạm!");
        } catch (i) {
          FuiToast.error("Sao chép thất bại: " + i);
        }
        e.remove();
      }
    });
  }

  // Hàm gọi nạp tệp cấu hình
  function loadAndRenderConfig() {
    fetch(`./profile_config.json?t=${Date.now()}`)
      .then(r => r.json())
      .then(config => {
        initAndRender(config);
      })
      .catch(err => {
        console.error("Lỗi khi tải cấu hình profile:", err);
      });
  }
  
  // Nạp lần đầu tiên khi trang mở ra
  loadAndRenderConfig();

  // --- LẮNG NGHE ĐỒNG BỘ THỜI GIAN THỰC KHÔNG TẢI LẠI TRANG (AJAX SYNC) ---
  const bc = new BroadcastChannel('profile_updates');
  bc.onmessage = (event) => {
    if (event.data.type === 'update') {
      console.log("Nhận tin báo cập nhật cấu hình! Đang tải và vẽ lại...");
      loadAndRenderConfig();
    }
  };
})();
