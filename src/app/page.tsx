import { ArrowDownRight, ArrowRight, CakeSlice, Check, Heart, Link2, Sparkles } from "lucide-react";

const steps = [
  { number: "01", title: "Make it yours", text: "Choose the layers, frosting, candles and little details that feel just right.", icon: Sparkles },
  { number: "02", title: "Bring everyone in", text: "Share one simple link. Friends and family can join from any device.", icon: Link2 },
  { number: "03", title: "Make the moment", text: "Gather around, make a wish and cut the cake together in real time.", icon: CakeSlice },
];

const occasions = ["Birthdays", "Anniversaries", "Graduations", "Just because"];

function CakeIllustration() {
  return <div className="cake-scene" aria-label="Illustration of a three-tier pink celebration cake with glowing candles" role="img">
    <div className="cake-halo" />
    <div className="sparkle s1">✦</div><div className="sparkle s2">✧</div><div className="sparkle s3">✦</div><div className="sparkle s4">✧</div>
    <div className="candle candle-one"><i /></div><div className="candle candle-two"><i /></div><div className="candle candle-three"><i /></div>
    <div className="cake cake-top"><div className="icing icing-top" /><span className="berry b1" /><span className="berry b2" /><span className="berry b3" /></div>
    <div className="cake cake-mid"><div className="icing icing-mid" /><span className="cream c1">✿</span><span className="cream c2">✿</span><span className="cream c3">✿</span></div>
    <div className="cake cake-bottom"><div className="icing icing-bottom" /><span className="sprinkles">·　✦　·　✧　·　✦　·</span></div>
    <div className="cake-plate" /><div className="cake-shadow" />
  </div>;
}

export default function Home() {
  return <main>
    <nav className="nav wrap">
      <a className="brand" href="#top" aria-label="CakeTogether home"><span className="brand-mark"><CakeSlice size={19} strokeWidth={1.8} /></span><span>Cake<span className="brand-light">Together</span></span></a>
      <div className="nav-links"><a href="#how">How it works</a><a href="#moments">Occasions</a><a href="#about">Our story</a></div>
      <a className="nav-cta" href="/create">Design your cake <ArrowRight size={15} /></a>
    </nav>

    <section className="hero wrap" id="top">
      <div className="hero-copy">
        <div className="eyebrow"><span className="live-dot" /> A little closer, wherever you are</div>
        <h1>Some moments<br />are better <em>shared.</em></h1>
        <p className="hero-text">Bring your favorite people around one very special cake. Make a wish, light the candles and celebrate together from anywhere.</p>
        <div className="hero-actions"><a href="#start" className="button button-primary">Create your celebration <ArrowRight size={17} /></a><a href="#how" className="button button-quiet">See how it works <ArrowDownRight size={16} /></a></div>
        <div className="social-proof"><div className="avatar-stack"><span>A</span><span>M</span><span>J</span><span>+</span></div><div><div className="proof-stars">★★★★★</div><p>Made for the people who matter</p></div></div>
      </div>
      <div className="hero-art"><div className="art-note note-left"><span>✧</span> A wish made<br />together</div><CakeIllustration /><div className="art-note note-right"><Heart size={14} fill="currentColor" /> all the love,<br />in one place</div><div className="art-caption">your people. your moment. <span>♡</span></div></div>
      <a className="scroll-cue" href="#how"><span /> Scroll to explore</a>
    </section>

    <section className="intro-band"><div className="wrap intro-inner"><span className="tiny-label">A celebration, reimagined</span><p>Because distance should never mean<br className="desktop-break" /> missing out on <em>the good stuff.</em></p><div className="intro-stamp"><span>✦</span> MADE TO<br />BE SHARED</div></div></section>

    <section className="how wrap" id="how"><div className="section-heading"><div><span className="tiny-label">Easy as one, two, three</span><h2>Make a moment<br /><em>they’ll remember.</em></h2></div><p>No downloads, no fuss. Just a thoughtful little space to bring everyone together when it matters.</p></div>
      <div className="steps">{steps.map(({ number, title, text, icon: Icon }) => <article className="step-card" key={number}><div className="step-top"><span>{number}</span><Icon size={21} strokeWidth={1.6} /></div><h3>{title}</h3><p>{text}</p><a href="#start" aria-label={`Learn more: ${title}`}><ArrowRight size={17} /></a></article>)}</div>
    </section>

    <section className="moments" id="moments"><div className="wrap moments-inner"><div><span className="tiny-label">For every reason to gather</span><h2>Big days. Little days.<br /><em>All your days.</em></h2></div><div className="occasion-list">{occasions.map((o, i) => <div className="occasion" key={o}><span>0{i + 1}</span>{o}<Check size={15} /></div>)}</div><div className="moment-doodle">✳<span>celebrate<br />anything</span></div></div></section>

    <section className="closing wrap" id="start"><div className="closing-card"><div className="closing-spark">✧</div><span className="tiny-label">Your people are one link away</span><h2>Let’s make room<br />for a <em>little joy.</em></h2><p>Set the table, send the invite, and save a seat for everyone you love.</p><a href="/create" className="button button-primary">Design your cake <ArrowRight size={17} /></a><div className="closing-flower">✿</div></div></section>

    <footer className="footer wrap" id="about"><a className="brand" href="#top"><span className="brand-mark"><CakeSlice size={18} /></span><span>Cake<span className="brand-light">Together</span></span></a><p>Distance doesn’t stop celebrations.</p><div className="footer-links"><a href="#how">How it works</a><a href="/faq">FAQ</a><a href="/privacy">Privacy</a></div><span className="copyright">© 2026 CakeTogether</span></footer>
  </main>;
}
