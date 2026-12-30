import Link from "next/link";
import {
  ArrowRight,
  Heart,
  Sparkles,
  Gem,
  Flower2,
} from "lucide-react";

export const metadata = {
  title: "About Us | Sanketbhai Jewellery",
  description:
    "Discover Sanketbhai Jewellery, a modern online jewellery brand offering beautiful gold, silver, and artificial jewellery for women who love elegance and style.",
};

const values = [
  {
    icon: Sparkles,
    title: "Discover Something New",
    description:
      "We believe jewellery is an ever-evolving expression of style. Explore designs that bring a fresh touch to your everyday look and special occasions.",
  },
  {
    icon: Heart,
    title: "Made for Your Style",
    description:
      "Every woman has her own unique style. Our collections celebrate individuality, helping you find ornaments that feel truly yours.",
  },
  {
    icon: Gem,
    title: "Jewellery for Every Moment",
    description:
      "From everyday elegance to festive celebrations, discover jewellery that complements different moments, moods, and occasions.",
  },
];

export default function AboutUsPage() {
  return (
    <div className="bg-[#FFFCF8] text-[#30201F]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#30201F]">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#D6B58B]/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#D6B58B]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 md:grid-cols-2 md:py-28 lg:px-10">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-[#D6B58B]">
              Our Story
            </p>

            <h1 className="font-serif text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
              Jewellery That
              <span className="mt-2 block italic text-[#D6B58B]">
                Speaks Your Style
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-sm leading-8 text-white/70 sm:text-base">
              Welcome to Sanketbhai Jewellery — a modern online jewellery
              destination for women who love elegance, beautiful ornaments,
              and discovering something new.
            </p>

            <p className="mt-4 max-w-lg text-sm leading-8 text-white/70 sm:text-base">
              We believe jewellery is more than an accessory. It is a way
              to express your personality, celebrate your moments, and
              embrace your own unique style.
            </p>

            <Link
              href="/shop"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#D6B58B] px-7 py-3.5 text-sm font-semibold text-[#30201F] transition hover:bg-[#E5C9A5]"
            >
              Explore Our Collection
              <ArrowRight size={17} />
            </Link>
          </div>

          {/* Decorative Jewellery Visual */}
          <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center">
            <div className="absolute inset-5 rounded-full border border-[#D6B58B]/20" />
            <div className="absolute inset-12 rounded-full border border-[#D6B58B]/30" />
            <div className="absolute inset-20 rounded-full border border-[#D6B58B]/40" />

            <div className="relative flex h-64 w-64 flex-col items-center justify-center rounded-full bg-linear-to-br from-[#4A302C] to-[#241817] shadow-2xl sm:h-72 sm:w-72">
              <Flower2
                size={75}
                strokeWidth={1}
                className="text-[#D6B58B]"
              />

              <p className="mt-5 font-serif text-2xl italic text-[#D6B58B]">
                Timeless
              </p>

              <p className="mt-1 text-xs uppercase tracking-[0.25em] text-white/60">
                Beauty & Elegance
              </p>
            </div>

            <Sparkles
              size={25}
              className="absolute right-10 top-12 text-[#D6B58B]"
            />

            <Sparkles
              size={18}
              className="absolute bottom-14 left-10 text-[#D6B58B]/70"
            />
          </div>
        </div>
      </section>

      {/* Brand Introduction */}
      <section className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-8 md:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#A17B50]">
          Who We Are
        </p>

        <h2 className="mt-5 font-serif text-3xl leading-snug sm:text-4xl md:text-5xl">
          A Love for Jewellery.
          <span className="block italic text-[#A17B50]">
            A Passion for Style.
          </span>
        </h2>

        <div className="mx-auto mt-8 max-w-3xl space-y-5 text-sm leading-8 text-[#6B5550] sm:text-base">
          <p>
            Sanketbhai Jewellery is a modern online jewellery brand created
            for women who love adorning themselves with beautiful ornaments.
            We understand that jewellery holds a special place in the way
            women express their personality and style.
          </p>

          <p>
            Our collection brings together gold, silver, and artificial
            jewellery, offering different styles for different preferences
            and occasions. Whether you love delicate everyday pieces or
            eye-catching designs, we believe there is always something
            beautiful waiting to be discovered.
          </p>

          <p>
            Our vision is to make discovering jewellery an enjoyable and
            inspiring experience — where every visit brings you closer
            to a design you love.
          </p>
        </div>
      </section>

      {/* Collections */}
      <section className="bg-[#F5EDE4] px-5 py-20 sm:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#A17B50]">
              Our Collections
            </p>

            <h2 className="mt-5 font-serif text-3xl sm:text-4xl">
              Beautiful Jewellery for Every Style
            </h2>

            <p className="mt-5 text-sm leading-7 text-[#6B5550] sm:text-base">
              Explore a variety of jewellery styles designed to complement
              your personality, your wardrobe, and the moments that matter.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Gold */}
            <div className="group rounded-2xl border border-[#D6B58B]/30 bg-[#FFFCF8] p-8 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D6B58B]/20">
                <Gem size={27} className="text-[#A17B50]" />
              </div>

              <h3 className="mt-6 font-serif text-2xl">Gold Jewellery</h3>

              <p className="mt-3 text-sm leading-7 text-[#6B5550]">
                Discover gold jewellery that brings warmth, elegance, and
                a graceful touch to your look.
              </p>
            </div>

            {/* Silver */}
            <div className="group rounded-2xl border border-[#D6B58B]/30 bg-[#FFFCF8] p-8 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D6B58B]/20">
                <Sparkles size={27} className="text-[#A17B50]" />
              </div>

              <h3 className="mt-6 font-serif text-2xl">Silver Jewellery</h3>

              <p className="mt-3 text-sm leading-7 text-[#6B5550]">
                Explore silver jewellery with beautiful designs that add
                charm and sophistication to different occasions.
              </p>
            </div>

            {/* Artificial */}
            <div className="group rounded-2xl border border-[#D6B58B]/30 bg-[#FFFCF8] p-8 transition hover:-translate-y-1 hover:shadow-lg sm:col-span-2 lg:col-span-1">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#D6B58B]/20">
                <Heart size={27} className="text-[#A17B50]" />
              </div>

              <h3 className="mt-6 font-serif text-2xl">
                Artificial Jewellery
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#6B5550]">
                Find stylish and expressive ornaments that let you experiment
                with new looks and celebrate your individuality.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Values */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-24 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#A17B50]">
            What We Believe
          </p>

          <h2 className="mt-5 font-serif text-3xl sm:text-4xl">
            The Things That Inspire Us
          </h2>
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {values.map((value) => {
            const Icon = value.icon;

            return (
              <div key={value.title} className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F5EDE4]">
                  <Icon size={29} className="text-[#A17B50]" />
                </div>

                <h3 className="mt-6 font-serif text-xl">
                  {value.title}
                </h3>

                <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-[#6B5550]">
                  {value.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-[#30201F] px-5 py-16 text-center sm:px-8 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#D6B58B]">
          Find Your Favourite
        </p>

        <h2 className="mx-auto mt-5 max-w-2xl font-serif text-3xl leading-snug text-white sm:text-4xl">
          Every Ornament Tells a Story.
          <span className="mt-2 block italic text-[#D6B58B]">
            Let Yours Begin Here.
          </span>
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/70">
          Explore Sanketbhai Jewellery and discover ornaments that
          complement your style and make every moment feel special.
        </p>

        <Link
          href="/shop"
          className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#D6B58B] px-7 py-3.5 text-sm font-semibold text-[#30201F] transition hover:bg-[#E5C9A5]"
        >
          Shop Now
          <ArrowRight size={17} />
        </Link>
      </section>
    </div>
  );
}