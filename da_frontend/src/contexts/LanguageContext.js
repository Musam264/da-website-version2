import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";

const LanguageContext = createContext();

const translations = {
  en: {
    nav: {
      about: "DA",
      projects: "Projects",
      writings: "Writings",
      works: "Works",
      contact: "Contact",
      login: "Login",
      mypage: "MYPAGE",
    },
    about: {
      description: `I aim to bring my ideas to life <strong>without being bound by representations</strong>. My
        work spans across various digital media—including games, web,
        applications, and interactive art—always focusing on the <strong>essence</strong> rather
        than the medium. For me, technology is merely a tool; <strong>what truly matters</strong>
        is conveying a <strong>feeling</strong> or sparking <strong>movement</strong> in someone's mind. I value
        <strong>efficiency</strong> and <strong>authenticity</strong> above all. I don't showcase work I'm not
        proud of, and I always listen to feedback without resistance. I stay
        open to new tools and platforms, and I enjoy experimenting and
        prototyping as part of the creative process. <strong>At the heart of everything</strong>
        I do is the execution of turning <strong>imagination</strong> into something <strong>real</strong>—something that
        might surprise, delight, or quietly make someone stop and think.`,
      tags: {
        game: "#Game",
        application: "#Application",
        web: "#Web",
        interactiveArt: "#Interactive Art",
      },
    },
    contact: {
      title: "Contact",
      description: "I'm always open to new opportunities, collaborations, and conversations. Whether you'd like to work together or just say hello, feel free to reach out anytime.",
      email: "Email",
      social: "Social",
    },
    login: {
      title: "Login",
      description: "Sign in to access your account.",
      signupPrompt: "Don't have an account?",
      signupAction: "Sign Up",
      emailOrId: "Email or ID",
      emailOrIdPlaceholder: "Enter your email or ID",
      email: "Email",
      password: "Password",
      passwordPlaceholder: "Enter your password",
      submit: "Sign In",
      loading: "Signing in...",
      error: "Invalid email or password. Please try again.",
      invalidCredentials: "Invalid email/ID or password. Please try again.",
    },
    objects: {
      musam: "Musam is a 2D art project that explores visual rhythm and composition through the lens of digital minimalism, created entirely using...",
      ctrlShf: "Navb is a personalized language acquisition platform that leverages AI script analysis and repeated practice (shadowing) bas..",
      navb: "Ctrl + SHF is a game development team that created the game \"Myung-hwa's Daily Life\" as part of the Netmarble Game Academy.",
    },
    writings: {
      daLogs: "An ongoing log of design observations, technical experiments, and creative reflections. Follow active projects, process notes, and ideas in progress.",
      speculativeReality: "Speculative essays exploring future-facing narratives, design fictions, and alternative worlds—critical thinking at the edge of imagination.",
      thoughts: "Short-form reflections on creativity, craft, and the emotional landscape of making things.",
    },
    signup: {
      title: "Sign Up",
      description: "Create a new account.",
      id: "ID",
      idPlaceholder: "Enter your ID",
      email: "Email",
      emailPlaceholder: "Enter your email address",
      password: "Password",
      passwordPlaceholder: "Enter your password",
      confirmPassword: "Confirm Password",
      confirmPasswordPlaceholder: "Confirm your password",
      submit: "Sign Up",
      loading: "Creating account...",
      emptyId: "Please enter your ID.",
      emptyEmail: "Please enter your email address.",
      invalidEmail: "Please enter a valid email address.",
      emptyPassword: "Please enter your password.",
      emptyConfirmPassword: "Please confirm your password.",
      passwordMismatch: "Passwords do not match.",
      passwordLength: "Password must be at least 6 characters long.",
      genericError: "Signup failed. Currently, signup is not available.",
      duplicateId: "This ID is already in use.",
      duplicateEmail: "This email is already in use.",
      haveAccountPrompt: "Already have an account?",
      signinAction: "Login",
    },
    mypage: {
      description: "View and manage your account information.",
      userId: "User ID",
      email: "Email",
      logout: "Logout",
    },
  },
  ko: {
    nav: {
      about: "DA",
      projects: "Projects",
      writings: "Writings",
      works: "Works",
      contact: "Contact",
      login: "Login",
      mypage: "MYPAGE",
    },
    about: {
      description: `저는 <strong>표상에 얽매이지 않고</strong> 아이디어를 현실로 만들어내는 것을 목표로 합니다. 제
        작업은 게임, 웹, 애플리케이션, 인터랙티브 아트를 포함한 다양한 디지털 미디어에 걸쳐 있으며,
        항상 매체보다는 <strong>본질</strong>에 집중합니다. 제게 기술은 단지 도구일 뿐입니다. <strong>정말 중요한 것은</strong>
        누군가의 마음에 <strong>감정</strong>을 전달하거나 <strong>움직임</strong>을 불러일으키는 것입니다. 저는 무엇보다도
        <strong>효율성</strong>과 <strong>진정성</strong>을 중시합니다. 자랑스럽지 않은 작업은 보여주지 않으며,
        저항 없이 항상 피드백을 듣습니다. 새로운 도구와 플랫폼에 열려 있으며,
        창작 과정의 일부로 실험과 프로토타이핑을 즐깁니다. 제가 하는 모든 일의 <strong>중심에는</strong>
        <strong>상상력</strong>을 <strong>실제</strong>로 만드는 실행이 있습니다—누군가를 놀라게 하거나, 기쁘게 하거나,
        조용히 멈춰서 생각하게 만들 수 있는 무언가로요.`,
      tags: {
        game: "#Game",
        application: "#Application",
        web: "#Web",
        interactiveArt: "#Interactive Art",
      },
    },
    contact: {
      title: "Contact",
      description: "새로운 기회, 협업, 대화에 항상 열려있습니다. 함께 작업하고 싶거나 그냥 한번 인사하고 싶은거라도 언제나 연락주셔도 좋아요.",
      email: "Email",
      social: "Social",
    },
    login: {
      title: "Login",
      description: "계정에 로그인하세요.",
      signupPrompt: "계정이 없으신가요?",
      signupAction: "회원가입",
      signupActionAlt: "회원가입하기",
      emailOrId: "이메일 또는 아이디",
      emailOrIdPlaceholder: "이메일 또는 아이디를 입력하세요",
      email: "이메일",
      password: "비밀번호",
      passwordPlaceholder: "비밀번호를 입력하세요",
      submit: "로그인",
      loading: "로그인 중...",
      error: "이메일 또는 비밀번호가 올바르지 않습니다. 다시 시도해주세요.",
      invalidCredentials: "이메일/아이디 또는 비밀번호가 올바르지 않습니다. 다시 시도해주세요.",
    },
    objects: {
      musam: "Musam은 디지털 미니멀리즘의 관점에서 시각적 리듬과 구성을 탐구하는 2D 아트 프로젝트로, 완전히...",
      ctrlShf: "Navb는 AI 스크립트 분석과 반복 연습(섀도잉)을 활용한 개인화된 언어 습득 플랫폼입니다...",
      navb: "Ctrl + SHF는 넷마블 게임 아카데미의 일환으로 게임 \"명화의 일상\"을 제작한 게임 개발 팀입니다.",
    },
    writings: {
      daLogs: "디자인 관찰, 기술 실험, 창작에 대한 생각을 기록하는 연속적인 로그입니다. 진행 중인 프로젝트와 작업 메모, 새롭게 떠오르는 아이디어를 따라가 보세요.",
      speculativeReality: "미래 지향적 서사와 디자인 픽션, 대안적 세계를 탐구하는 사변적 에세이로 상상력의 경계에서 비판적 사고를 펼칩니다.",
      thoughts: "창의성, 장인정신, 무언가를 만들어 가는 감정의 풍경을 담은 짧은 성찰입니다.",
    },
    signup: {
      title: "회원가입",
      description: "새 계정을 만들어 보세요.",
      id: "ID",
      idPlaceholder: "아이디를 입력하세요",
      email: "이메일",
      emailPlaceholder: "이메일 주소를 입력하세요",
      password: "비밀번호",
      passwordPlaceholder: "비밀번호를 입력하세요",
      confirmPassword: "비밀번호 확인",
      confirmPasswordPlaceholder: "비밀번호를 다시 입력하세요",
      submit: "회원가입",
      loading: "계정 생성 중...",
      emptyId: "ID를 입력해주세요.",
      emptyEmail: "이메일 주소를 입력해주세요.",
      invalidEmail: "올바른 이메일 주소를 입력해주세요.",
      emptyPassword: "비밀번호를 입력해주세요.",
      emptyConfirmPassword: "비밀번호 확인을 입력해주세요.",
      passwordMismatch: "비밀번호가 일치하지 않습니다.",
      passwordLength: "비밀번호는 최소 6자 이상이어야 합니다.",
      genericError: "회원가입에 실패했습니다, 현재는 회원가입이 불가능합니다.",
      duplicateId: "이미 사용 중인 ID입니다.",
      duplicateEmail: "이미 사용 중인 이메일입니다.",
      haveAccountPrompt: "이미 계정이 있으신가요?",
      signinAction: "로그인",
    },
    mypage: {
      description: "내 계정 정보를 확인하고 관리하세요.",
      userId: "사용자 ID",
      email: "이메일",
      logout: "로그아웃",
    },
  },
  ja: {
    nav: {
      about: "DA",
      projects: "Projects",
      writings: "Writings",
      works: "Works",
      contact: "Contact",
      login: "Login",
      mypage: "MYPAGE",
    },
    about: {
      description: `私は<strong>表象に縛られずに</strong>アイデアを現実に変えることを目指しています。私の
        作品はゲーム、ウェブ、アプリケーション、インタラクティブアートを含む様々なデジタルメディアに
        またがり、常にメディアよりも<strong>本質</strong>に焦点を当てています。私にとって技術は単なる道具です。
        <strong>本当に重要なのは</strong>誰かの心に<strong>感情</strong>を伝えたり、<strong>動き</strong>を生み出すことです。
        私は何よりも<strong>効率性</strong>と<strong>真正性</strong>を重視します。誇りを持てない作品は見せず、
        抵抗なく常にフィードバックに耳を傾けます。新しいツールやプラットフォームに開かれており、
        創造プロセスの一部として実験とプロトタイピングを楽しんでいます。私が行うすべての<strong>中心には</strong>
        <strong>想像力</strong>を<strong>現実</strong>に変える実行があります—誰かを驚かせたり、喜ばせたり、
        静かに立ち止まって考えさせることができる何かに。`,
      tags: {
        game: "#Game",
        application: "#Application",
        web: "#Web",
        interactiveArt: "#Interactive Art",
      },
    },
    contact: {
      title: "Contact",
      description: "新しい機会、コラボレーション、そして会話にいつでも開かれています。一緒に取り組みたい方はもちろん、軽くご挨拶だけでも、いつでもお気軽にご連絡ください。",
      email: "Email",
      social: "Social",
    },
    login: {
      title: "Login",
      description: "アカウントにログインしてください。",
      signupPrompt: "アカウントをお持ちではありませんか？",
      signupAction: "新規登録",
      emailOrId: "メールまたはID",
      emailOrIdPlaceholder: "メールまたはIDを入力してください",
      email: "メール",
      password: "パスワード",
      passwordPlaceholder: "パスワードを入力してください",
      submit: "ログイン",
      loading: "ログイン中...",
      error: "メールまたはパスワードが正しくありません。もう一度お試しください。",
      invalidCredentials: "メール/ID またはパスワードが正しくありません。もう一度お試しください。",
    },
    objects: {
      musam: "Musamは、デジタルミニマリズムのレンズを通じて視覚的なリズムと構成を探求する2Dアートプロジェクトで、完全に...",
      ctrlShf: "Navbは、AIスクリプト分析と反復練習（シャドーイング）を活用したパーソナライズされた言語習得プラットフォームです...",
      navb: "Ctrl + SHFは、ネッマーブルゲームアカデミーの一環としてゲーム「明花の日常」を制作したゲーム開発チームです。",
    },
    writings: {
      daLogs: "デザインの観察、技術実験、創作に関する思考を綴る継続的なログです。進行中のプロジェクトや制作メモ、新しく生まれるアイデアを追いかけてください。",
      speculativeReality: "未来志向の物語やデザインフィクション、オルタナティブな世界を探求する投機的エッセイ。想像力の境界で批判的思考を展開します。",
      thoughts: "創造性、クラフト、ものづくりの感情の風景についての短いリフレクションです。",
    },
    signup: {
      title: "新規登録",
      description: "新しいアカウントを作成します。",
      id: "ID",
      idPlaceholder: "IDを入力してください",
      email: "メール",
      emailPlaceholder: "メールアドレスを入力してください",
      password: "パスワード",
      passwordPlaceholder: "パスワードを入力してください",
      confirmPassword: "パスワード（確認）",
      confirmPasswordPlaceholder: "パスワードを再度入力してください",
      submit: "登録",
      loading: "アカウント作成中...",
      emptyId: "IDを入力してください。",
      emptyEmail: "メールアドレスを入力してください。",
      invalidEmail: "有効なメールアドレスを入力してください。",
      emptyPassword: "パスワードを入力してください。",
      emptyConfirmPassword: "パスワード（確認）を入力してください。",
      passwordMismatch: "パスワードが一致しません。",
      passwordLength: "パスワードは6文字以上で入力してください。",
      genericError: "登録に失敗しました。現在、登録は利用できません。",
      duplicateId: "このIDは既に使用されています。",
      duplicateEmail: "このメールアドレスは既に使用されています。",
      haveAccountPrompt: "すでにアカウントをお持ちですか？",
      signinAction: "ログイン",
    },
    mypage: {
      description: "アカウント情報を確認して管理します。",
      userId: "ユーザーID",
      email: "メール",
      logout: "ログアウト",
    },
  },
  es: {
    nav: {
      about: "DA",
      projects: "Projects",
      writings: "Writings",
      works: "Works",
      contact: "Contact",
      login: "Login",
      mypage: "MYPAGE",
    },
    about: {
      description: `Me propongo dar vida a mis ideas <strong>sin estar atado a las representaciones</strong>. Mi
        trabajo abarca varios medios digitales—incluyendo juegos, web,
        aplicaciones y arte interactivo—siempre enfocándome en la <strong>esencia</strong> más que
        en el medio. Para mí, la tecnología es meramente una herramienta; <strong>lo que realmente importa</strong>
        es transmitir un <strong>sentimiento</strong> o generar <strong>movimiento</strong> en la mente de alguien. Valoro
        la <strong>eficiencia</strong> y la <strong>autenticidad</strong> por encima de todo. No muestro trabajos de los que no estoy
        orgulloso, y siempre escucho los comentarios sin resistencia. Me mantengo
        abierto a nuevas herramientas y plataformas, y disfruto experimentando y
        creando prototipos como parte del proceso creativo. <strong>En el corazón de todo</strong>
        lo que hago está la ejecución de convertir la <strong>imaginación</strong> en algo <strong>real</strong>—algo que
        pueda sorprender, deleitar o hacer que alguien se detenga y piense en silencio.`,
      tags: {
        game: "#Game",
        application: "#Application",
        web: "#Web",
        interactiveArt: "#Interactive Art",
      },
    },
    contact: {
      title: "Contact",
      description: "Siempre estoy abierto a nuevas oportunidades, colaboraciones y conversaciones. Si te gustaría trabajar juntos o simplemente saludar, no dudes en contactarme en cualquier momento.",
      email: "Email",
      social: "Social",
    },
    login: {
      title: "Login",
      description: "Inicia sesión en tu cuenta.",
      signupPrompt: "¿No tienes una cuenta?",
      signupAction: "Registrarse",
      emailOrId: "Correo o ID",
      emailOrIdPlaceholder: "Introduce tu correo o ID",
      email: "Correo electrónico",
      password: "Contraseña",
      passwordPlaceholder: "Introduce tu contraseña",
      submit: "Iniciar sesión",
      loading: "Iniciando sesión...",
      error: "Correo electrónico o contraseña incorrectos. Por favor, inténtalo de nuevo.",
      invalidCredentials: "Correo/ID o contraseña incorrectos. Por favor, inténtalo de nuevo.",
    },
    objects: {
      musam: "Musam es un proyecto de arte 2D que explora el ritmo visual y la composición a través de la lente del minimalismo digital, creado completamente usando...",
      ctrlShf: "Navb es una plataforma personalizada de adquisición de idiomas que aprovecha el análisis de guiones de IA y la práctica repetida (shadowing)...",
      navb: "Ctrl + SHF es un equipo de desarrollo de juegos que creó el juego \"La vida diaria de Myung-hwa\" como parte de la Academia de Juegos Netmarble.",
    },
    writings: {
      daLogs: "Un registro continuo de observaciones de diseño, experimentos técnicos y reflexiones creativas. Sigue los proyectos en curso, las notas de proceso y las ideas en desarrollo.",
      speculativeReality: "Ensayos especulativos que exploran narrativas orientadas al futuro, ficciones de diseño y mundos alternativos: pensamiento crítico en el límite de la imaginación.",
      thoughts: "Reflexiones breves sobre la creatividad, el oficio y el paisaje emocional de la création.",
    },
    signup: {
      title: "Registrarse",
      description: "Crea una nueva cuenta.",
      id: "ID",
      idPlaceholder: "Introduce tu ID",
      email: "Correo electrónico",
      emailPlaceholder: "Introduce tu dirección de correo electrónico",
      password: "Contraseña",
      passwordPlaceholder: "Introduce tu contraseña",
      confirmPassword: "Confirmar contraseña",
      confirmPasswordPlaceholder: "Confirma tu contraseña",
      submit: "Registrarse",
      loading: "Creando cuenta...",
      emptyId: "Por favor, introduce tu ID.",
      emptyEmail: "Por favor, introduce tu dirección de correo electrónico.",
      invalidEmail: "Por favor, introduce una dirección de correo válida.",
      emptyPassword: "Por favor, introduce tu contraseña.",
      emptyConfirmPassword: "Por favor, confirma tu contraseña.",
      passwordMismatch: "Las contraseñas no coinciden.",
      passwordLength: "La contraseña debe tener al menos 6 caracteres.",
      genericError: "El registro falló. Actualmente, el registro no está disponible.",
      duplicateId: "Este ID ya está en uso.",
      duplicateEmail: "Este correo electrónico ya está en uso.",
      haveAccountPrompt: "¿Ya tienes una cuenta?",
      signinAction: "Iniciar sesión",
    },
    mypage: {
      description: "Revisa y gestiona la información de tu cuenta.",
      userId: "ID de usuario",
      email: "Correo electrónico",
      logout: "Cerrar sesión",
    },
  },
  fr: {
    nav: {
      about: "DA",
      projects: "Projects",
      writings: "Writings",
      works: "Works",
      contact: "Contact",
      login: "Login",
      mypage: "MYPAGE",
    },
    about: {
      description: `Je cherche à donner vie à mes idées <strong>sans être limité par les représentations</strong>. Mon travail s'étend à travers divers médias numériques — jeux, web, applications et art interactif — en me concentrant toujours sur <strong>l'essence</strong> plutôt que sur le médium. La technologie n'est qu'un outil ; <strong>ce qui compte vraiment</strong>, c'est transmettre une <strong>émotion</strong> ou susciter un <strong>élan</strong> dans l'esprit de quelqu'un. J'accorde de la valeur à <strong>l'efficacité</strong> et à <strong>l'authenticité</strong>.`,
      tags: {
        game: "#Game",
        application: "#Application",
        web: "#Web",
        interactiveArt: "#Interactive Art",
      },
    },
    contact: {
      title: "Contact",
      description: "Je suis toujours ouvert aux nouvelles opportunités, collaborations et conversations. Que vous souhaitiez travailler ensemble ou simplement dire bonjour, n'hésitez pas à me contacter à tout moment.",
      email: "Email",
      social: "Réseaux",
    },
    login: {
      title: "Login",
      description: "Connectez-vous à votre compte.",
      signupPrompt: "Vous n'avez pas de compte ?",
      signupAction: "S'inscrire",
      emailOrId: "E-mail ou ID",
      emailOrIdPlaceholder: "Saisissez votre e-mail ou ID",
      email: "E-mail",
      password: "Mot de passe",
      passwordPlaceholder: "Saisissez votre mot de passe",
      submit: "Se connecter",
      loading: "Connexion en cours...",
      error: "E-mail ou mot de passe incorrect. Veuillez réessayer.",
      invalidCredentials: "E-mail/ID ou mot de passe incorrect. Veuillez réessayer.",
    },
    objects: {
      musam:
        "Musam est un projet d'art 2D explorant le rythme visuel et la composition à travers le prisme du minimalisme numérique...",
      ctrlShf:
        "Navb est une plateforme personnalisée d'apprentissage des langues exploitant l'analyse IA des scripts et la pratique répétée (shadowing)...",
      navb:
        "Ctrl + SHF est une équipe de développement qui a créé le jeu 'La vie quotidienne de Myung-hwa' dans le cadre de la Netmarble Game Academy.",
    },
    writings: {
      daLogs:
        "Un journal continu d'observations de design, d'expérimentations techniques et de réflexions créatives.",
      speculativeReality:
        "Essais spéculatifs explorant des récits tournés vers l'avenir, des fictions de design et des mondes alternatifs.",
      thoughts:
        "Réflexions courtes sur la créativité, le métier et le paysage émotionnel de la création.",
    },
    signup: {
      title: "S'inscrire",
      description: "Créez un nouveau compte.",
      id: "ID",
      idPlaceholder: "Saisissez votre ID",
      email: "E-mail",
      emailPlaceholder: "Saisissez votre adresse e-mail",
      password: "Mot de passe",
      passwordPlaceholder: "Saisissez votre mot de passe",
      confirmPassword: "Confirmer le mot de passe",
      confirmPasswordPlaceholder: "Confirmez votre mot de passe",
      submit: "S'inscrire",
      loading: "Création du compte...",
      emptyId: "Veuillez saisir votre ID.",
      emptyEmail: "Veuillez saisir votre adresse e-mail.",
      invalidEmail: "Veuillez saisir une adresse e-mail valide.",
      emptyPassword: "Veuillez saisir votre mot de passe.",
      emptyConfirmPassword: "Veuillez confirmer votre mot de passe.",
      passwordMismatch: "Les mots de passe ne correspondent pas.",
      passwordLength: "Le mot de passe doit comporter au moins 6 caractères.",
      genericError: "Échec de l'inscription. Actuellement, l'inscription n'est pas disponible.",
      duplicateId: "Cet ID est déjà utilisé.",
      duplicateEmail: "Cet e-mail est déjà utilisé.",
      haveAccountPrompt: "Vous avez déjà un compte ?",
      signinAction: "Se connecter",
    },
    mypage: {
      description: "Consultez et gérez les informations de votre compte.",
      userId: "ID utilisateur",
      email: "E-mail",
      logout: "Se déconnecter",
    },
  },
};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const savedLanguage = localStorage.getItem("language");
    return savedLanguage || "en";
  });

  useEffect(() => {
    localStorage.setItem("language", language);
  }, [language]);

  const t = useCallback((key) => {
    const keys = key.split(".");
    let value = translations[language];
    for (const k of keys) {
      value = value?.[k];
    }
    return value || key;
  }, [language]);

  const toggleLanguage = useCallback((newLanguage) => {
    setLanguage(newLanguage);
  }, []);

  const contextValue = useMemo(
    () => ({ language, toggleLanguage, t }),
    [language, toggleLanguage, t]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

