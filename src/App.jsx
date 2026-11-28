import { useEffect, useState } from "react";
import PillNav from "./PillNav";
import LogoLoop from "./LogoLoop";
import FlexCarousel from "./FlexCarousel";
import Title from "./assets/Title.ttf";
import info_d from "./assets/info_d.png";
import kv from "./assets/kv.png";
import logo from "./assets/touch_hindi.png";
import our_sponsor from "./assets/our_sponsor.png";
import mlh from "./assets/mlh-logo-black.png";
import organizers_t from "./assets/organizers_t.png";
import aditya1 from "./assets/pics/aditya1.jpeg";
import jassi1 from "./assets/pics/jassi1.jpeg";
import aadarsh2 from "./assets/pics/aadarsh2.jpg";
import nitik4 from "./assets/pics/nitik4.jpg";
import school from "./assets/school.jpg"
import aditya3 from "./assets/pics/aditya3.jpg";
import jassi2 from "./assets/pics/jassi2.jpeg";
import nitik2 from "./assets/pics/nitik2.jpeg";
import aditya2 from "./assets/pics/aditya2.jpg";
import nitik3 from "./assets/pics/nitik3.jpeg";
import jassi3 from "./assets/pics/jassi3.jpg";
import jassi4 from "./assets/pics/jassi4.jpg";
import grass_h from "./assets/grass_hand.png";
import details_h from "./assets/details_head.png";
import main_img from "./assets/main_head.png";
import vansh1 from "./assets/pics/vansh1.jpeg";
import vansh2 from "./assets/pics/vansh2.jpeg";
import xyz from "./assets/xyz.png";
import education from "./assets/education.png";
import aadarsh1 from "./assets/pics/aadarsh1.jpeg";

const items = [
  { src: aditya1, alt: "Aditya very nice", title: "aditya the head organizer" },
  { src: jassi3, alt: "yes its me, same person coding this at 4am", title: "jassi the chief tech organizer" },
  { src: nitik4, alt: "nitik and jassi wow very cool guys", title: "nitik the vice-head organizer and jassi the chief tech organizer" },
  { src: vansh2, alt: "the designer (who is late many times)", title: "vansh the chief design organizer" },
  { src: aadarsh2, alt: "yes he did something very very cool", title: "aadarsh the logistics organizers" },
  { src: jassi1, alt: "yes its me, same person coding this at 4am now with nitik", title: "jassi the chief tech organizer (with nitik)" },
  { src: nitik2, alt: "nitik wow very cool guy", title: "nitik the vice-head organizer" },
  { src: aditya2, alt: "Aditya very very", title: "aditya the head organizer" },
  { src: jassi4, alt: "yes its me, same person coding this at 4am", title: "jassi the chief tech organizer" },
  { src: vansh1, alt: "the designer (who is late many times)", title: "vansh the chief design organizer" },
  { src: nitik3, alt: "nitik wow very cool guy", title: "nitik the vice-head organizer" },
  { src: aadarsh1, alt: "yes he did something", title: "aadarsh the logistics organizers" },
  { src: jassi2, alt: "nitik wow very cool guy", title: "nitik the chief vice-head organizer (with jassi)" },
  { src: aditya3, alt: "Aditya very nice organizer who is head", title: "aditya the head organizer" }
];

const imageLogos = [
  { src: xyz, alt: ".xyz", title: ".xyz", href: "https://gen.xyz/" },
  { src: education, alt: "Shekunj Education", title: "Shekunj Education", href: "https://www.shekunj.com/" },
  { src: mlh, alt: "MLH", title: "Major League Hacking", href: "https://www.mlh.com/" },
  { src: school, alt: "N. K. Bagrodia Public School", title: "N. K. Bagrodia Public School", href: "https://nkbpsdwarka.com/" },
];

function App() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    setIsMobile(mobile);
    if (mobile) {
      alert("this website took me ages and i mean ages and alot of effort to make so please open this on desktop for the most peak experience ever!!");
    }

    const updateViewportHeight = () => {
      document.documentElement.style.setProperty("--app-height", `${window.innerHeight}px`);
    };

    updateViewportHeight();
    window.addEventListener("resize", updateViewportHeight);
    window.addEventListener("orientationchange", updateViewportHeight);

    return () => {
      window.removeEventListener("resize", updateViewportHeight);
      window.removeEventListener("orientationchange", updateViewportHeight);
    };
  }, []);

  return (
    <main className="relative z-10 isolate min-h-screen">
      <link rel="icon" type="image/png" href={logo} />

      <style>{`
        @font-face {
          font-family: 'Title';
          src: url('${Title}') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
      `}</style>

      <div id="first" className="relative pb-16 md:pb-32 min-h-screen">
        <img
          id="logo"
          src={logo}
          alt="Touch Grass Delhi"
          style={{ position: "absolute", right: "1px", top: "10px" }}
          className="hidden md:block object-cover transition-transform duration-500 hover:rotate-10 z-30"
        />

        <div className="fixed top-0 inset-x-0 pt-4 md:pt-6 z-50 flex justify-center items-center px-2 pointer-events-none">
          <div className="pointer-events-auto max-w-full overflow-x-auto scrollbar-none flex justify-center items-center mx-auto">
            <PillNav
              items={[
                { label: "Start", href: "#first" },
                { label: "Sponsors", href: "#second" },
                { label: "Details", href: "#details" },
                { label: "Organizers", href: "#organizers" },
                { label: "Register", href: "https://docs.google.com/forms/d/e/1FAIpQLScF8G5HjINZx5b4ulPnZ7N5Ly30h4t9xGdVaWk2UocRqsythg/viewform?pli=1" },
                { label: "Contact Us", href: "https://docs.google.com/forms/d/e/1FAIpQLScF8G5HjINZx5b4ulPnZ7N5Ly30h4t9xGdVaWk2UocRqsythg/viewform?pli=1" }
              ]}
              activeHref="/"
              itemStyle="plain"
              hoverEffect="glide"
              indicator="pill"
              collapse="never"
              size="md"
            />
          </div>
        </div>

        <div className="relative flex flex-col justify-center items-center pt-24 md:pt-20">
          <img src={main_img} className="object-cover transition-transform duration-500 hover:scale-120 z-30 max-w-full md:max-w-full" />
        </div>
      </div>

      <div id="second" className="flex flex-col justify-center items-center mt-0 md:-mt-28 pb-5 w-full">
        <img
          src={our_sponsor}
          alt="Our sponsors"
          className="object-cover transition-transform duration-500 hover:rotate-10 hover:scale-125 z-30 mb-8 md:mb-0 max-w-[95%] md:max-w-full"
        />
        <hr className="w-full" />
        <div className="mt-0 md:-mt-24 w-full overflow-hidden bg-whitish h-24 md:h-auto flex flex-col justify-center">
          <hr></hr>
          <LogoLoop
            logos={imageLogos}
            layout={isMobile ? "straight" : "wave"}
            direction="left"
            labels="below"
            speed={100}
            hoverSpeed={0}
            logoHeight={isMobile ? 35 : 40}
            gap={isMobile ? 24 : 56}
            bend={0.5}
            focus={isMobile ? 0.2 : 1}
            magnify={isMobile ? 0 : 2}
            muted={1}
            tiltX={0}
            tiltY={0}
            fadeOutWidth={0}
            scrollBoost={0}
            fadeOut={true}
            step={true}
            draggable={false}
            scaleOnHover={true}
            intro={true}
            ariaLabel="Our Sponsors"
          />
          <hr></hr>
        </div>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
        <br></br>
      </div>

      <div id="details" className="flex flex-col justify-center items-center mt-0 md:-mt-28 pb-5 w-full">
        <br />
        <br />
        <br />
        <img
          src={details_h}
          className={`object-cover transition-transform duration-500 rotate-3 hover:scale-150 z-30 pt-10 md:pt-20 max-w-[95%] md:max-w-full ${
            isMobile ? "blur-none" : "blur-xs hover:blur-none"
          }`}
        />
        <img src={info_d} className="object-cover transition-transform duration-500 z-30 hover:scale-110 max-w-[90%] md:max-w-full" id="info_d"></img>
        <img src={grass_h} className="object-cover transition-transform duration-500 z-30 hover:scale-110 md:rotate-12 hover:-rotate-12 max-w-[95%] md:max-w-full"></img>
        <br></br>
        <br></br>
        <br></br>
      </div>

      <div id="organizers">
        <br />
        <br />

        <img
          src={organizers_t}
          alt="Our organizers"
          className="object-cover transition-transform duration-500 md:rotate-10 hover:-rotate-10 hover:scale-125 z-30 max-w-[95%] md:max-w-full mx-auto"
        />

        <hr />

        <div style={{ width: "100%", height: isMobile ? "450px" : "560px", position: "relative", backgroundColor: "#F9F6EE" }}>
          <FlexCarousel
            items={items}
            preset={isMobile ? "arch" : "liquid"}
            intro="bloom"
            cardHeight={isMobile ? 0.4 : 0.5}
            gap={isMobile ? 15 : 12}
            squeeze={isMobile ? 1 : 0.18}
            focusOnClick
            captions
            tilt={isMobile ? 10 : 41}
            autoplay
            interval={2}
          />
        </div>

        <hr />

        <hr />
      </div>
    </main>
  );
}

export default App;
