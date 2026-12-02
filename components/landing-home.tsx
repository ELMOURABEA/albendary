'use client'

import Image from 'next/image'
import { Button, Column, Grid, Link as CarbonLink, Theme, Tile } from '@carbon/react'
import { BRANCHES } from './bendary-data'

const services = [
  { number: '01', title: 'الأدوية والوصفات', description: 'اطلب احتياجاتك اليومية، ويراجع الصيدلي طلبك قبل التوصيل.' },
  { number: '02', title: 'العناية والجمال', description: 'اختيارات موثوقة للعناية بالبشرة والشعر ومنتجاتك المفضلة.' },
  { number: '03', title: 'الأم والطفل', description: 'مستلزمات يومية للأم والطفل مع نصيحة صيدلانية قريبة.' },
  { number: '04', title: 'الأجهزة الطبية', description: 'أجهزة ومستلزمات تساعدك على متابعة صحتك في البيت.' },
]

const branches = BRANCHES.slice(0, 3)

export default function LandingHome() {
  return (
    <Theme theme="white">
      <div className="landing-home" dir="rtl">
        <div className="home-ribbon">
          <Grid>
            <Column sm={4} md={8} lg={16}>
              <p>معك كل يوم، وعلى مدار الساعة <span aria-hidden="true">•</span> الخط الساخن <a href="tel:01200400094">012 0040 0094</a></p>
            </Column>
          </Grid>
        </div>

        <header className="home-header">
          <Grid>
            <Column sm={4} md={8} lg={16}>
              <div className="home-header__inner">
                <a className="home-brand" href="/" aria-label="صيدليات البنداري — الصفحة الرئيسية">
                  <Image src="/bendary-assets/1f679769500545ba-image_20261126_065221.webp" alt="شعار صيدليات البنداري" width={70} height={70} priority />
                  <span className="home-brand__copy">
                    <strong>صيدليات البنداري</strong>
                    <span>رعاية من القلب منذ 1980</span>
                  </span>
                </a>
                <nav className="home-nav" aria-label="التنقل الرئيسي">
                  <CarbonLink href="#services">خدماتنا</CarbonLink>
                  <CarbonLink href="#branches">فروعنا</CarbonLink>
                  <CarbonLink href="#about">عن البنداري</CarbonLink>
                </nav>
                <Button className="home-header__cta" href="/store" size="md">تسوّق الآن</Button>
              </div>
            </Column>
          </Grid>
        </header>

        <main id="main-content">
          <section className="home-hero" aria-labelledby="hero-title">
            <Grid>
              <Column sm={4} md={8} lg={7}>
                <div className="home-hero__copy">
                  <span className="home-eyebrow"><span className="home-eyebrow__dot" aria-hidden="true" /> خبرة من 1980، واهتمام بكل تفصيلة</span>
                  <h1 id="hero-title">صحتك أقرب،<br /><span>ورعايتك من القلب.</span></h1>
                  <p className="home-hero__lead">كل ما تحتاجه لصحتك وصحة أسرتك، من صيدلي تثق به إلى باب بيتك. نحن هنا لنسمعك ونساعدك، في أي وقت.</p>
                  <div className="home-hero__actions">
                    <Button href="/store" size="lg">ابدأ التسوّق</Button>
                    <Button href="tel:01200400094" kind="tertiary" size="lg">تحدث إلى صيدلي</Button>
                  </div>
                  <div className="home-hero__note"><span aria-hidden="true">✓</span> صيدلي يراجع طلبك قبل التوصيل</div>
                </div>
              </Column>
              <Column sm={4} md={8} lg={9}>
                <div className="home-hero__visual">
                  <Image className="home-hero__image" src="/bendary-assets/pharmacy-home-hero.png" alt="صيدلي يساعد أمّاً وطفلها في صيدلية البنداري" fill priority sizes="(max-width: 672px) 100vw, (max-width: 1056px) 100vw, 56vw" />
                  <div className="home-hero__badge"><strong>12</strong><span>فرع لخدمتك</span></div>
                  <div className="home-hero__caption"><span className="home-caption__mark" aria-hidden="true">ب</span><span><strong>قريبون منك</strong><small>في طنطا وخارجها</small></span></div>
                </div>
              </Column>
            </Grid>
          </section>

          <section className="home-proof" aria-label="مميزات صيدليات البنداري">
            <Grid>
              <Column sm={4} md={8} lg={16}>
                <div className="home-proof__row">
                  <div className="home-proof__item"><strong>منذ 1980</strong><span>خبرة نعتز بها</span></div>
                  <div className="home-proof__divider" aria-hidden="true" />
                  <div className="home-proof__item"><strong>12 فرعاً</strong><span>أقرب إليك أينما كنت</span></div>
                  <div className="home-proof__divider" aria-hidden="true" />
                  <div className="home-proof__item"><strong>24 ساعة</strong><span>لأن راحتك لا تنتظر</span></div>
                  <div className="home-proof__divider" aria-hidden="true" />
                  <div className="home-proof__item"><strong>30–45 دقيقة</strong><span>توصيل سريع بعناية</span></div>
                </div>
              </Column>
            </Grid>
          </section>

          <section className="home-section home-services" id="services" aria-labelledby="services-title">
            <Grid>
              <Column sm={4} md={8} lg={16}>
                <div className="home-section__heading">
                  <div><span className="home-kicker">رعايتك، كما تحبها</span><h2 id="services-title">كل احتياجاتك الصحية<br className="home-desktop-break" /> في مكان واحد</h2></div>
                  <p>من الدواء الذي تحتاجه إلى تفاصيل العناية اليومية، ستجد فريقاً جاهزاً لمساعدتك في كل خطوة.</p>
                </div>
              </Column>
              {services.map((service) => (
                <Column key={service.number} sm={4} md={4} lg={4}>
                  <Tile className="home-service-tile">
                    <div className="home-service-tile__top"><span>{service.number}</span><span className="home-service-tile__arrow" aria-hidden="true">↗</span></div>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                  </Tile>
                </Column>
              ))}
            </Grid>
          </section>

          <section className="home-delivery" aria-labelledby="delivery-title">
            <Grid>
              <Column sm={4} md={8} lg={10}>
                <span className="home-kicker">احتياجك يوصل لبابك</span>
                <h2 id="delivery-title">اطلب براحتك.<br />نوصلك بعناية.</h2>
                <p>اختر احتياجاتك من المتجر، وسيتأكد فريقنا من كل شيء قبل أن يصلك طلبك. ولو عندك سؤال، صيادلتنا على بُعد مكالمة.</p>
                <Button href="/store" kind="secondary" size="lg">اكتشف المتجر</Button>
              </Column>
              <Column sm={4} md={8} lg={6}>
                <div className="home-delivery__steps" aria-label="خطوات الطلب">
                  <div><span>١</span><p><strong>اختر ما تحتاجه</strong><small>من متجرنا الإلكتروني</small></p></div>
                  <div><span>٢</span><p><strong>نراجع طلبك</strong><small>مع صيدلي من فريقنا</small></p></div>
                  <div><span>٣</span><p><strong>يصلك لحد بابك</strong><small>في 30 إلى 45 دقيقة</small></p></div>
                </div>
              </Column>
            </Grid>
          </section>

          <section className="home-section home-branches" id="branches" aria-labelledby="branches-title">
            <Grid>
              <Column sm={4} md={8} lg={16}>
                <div className="home-section__heading home-section__heading--branches">
                  <div><span className="home-kicker">أهلاً بك في أي وقت</span><h2 id="branches-title">فروع قريبة منك</h2></div>
                  <Button href="/store" kind="ghost">استكشف كل الفروع</Button>
                </div>
              </Column>
              {branches.map((branch) => (
                <Column key={branch.code} sm={4} md={4} lg={5}>
                  <Tile className="home-branch-tile">
                    <span className="home-branch-tile__code">{branch.code}</span>
                    <h3>{branch.name}</h3>
                    <p>{branch.address}</p>
                    <a href={`tel:${branch.phone}`} aria-label={`اتصل بـ ${branch.name}`}>{branch.phone}</a>
                  </Tile>
                </Column>
              ))}
              <Column sm={4} md={8} lg={1}>
                <div className="home-branches__aside"><span>وفروعنا<br />أكثر مما تتوقع</span><strong>12</strong><span>موقعاً لخدمتك</span></div>
              </Column>
            </Grid>
          </section>

          <section className="home-contact" id="about" aria-labelledby="contact-title">
            <Grid>
              <Column sm={4} md={8} lg={11}>
                <span className="home-kicker">من عيلتنا لعيلتك</span>
                <h2 id="contact-title">رعاية من القلب.<br />منذ أكثر من 40 عاماً.</h2>
              </Column>
              <Column sm={4} md={8} lg={5}>
                <div className="home-contact__aside">
                  <p>بدأت حكايتنا برغبة بسيطة: أن يجد كل شخص من يسمعه ويهتم بصحته. واليوم، ما زالت هذه الحكاية تكبر مع كل فرع وكل عائلة نخدمها.</p>
                  <Button href="https://wa.me/201200400094" kind="secondary" size="lg" target="_blank" rel="noreferrer">تواصل معنا عبر واتساب</Button>
                </div>
              </Column>
            </Grid>
          </section>
        </main>

        <footer className="home-footer">
          <Grid>
            <Column sm={4} md={8} lg={16}>
              <div className="home-footer__inner">
                <a className="home-brand home-brand--footer" href="/" aria-label="صيدليات البنداري — الصفحة الرئيسية">
                  <Image src="/bendary-assets/1f679769500545ba-image_20261126_065221.webp" alt="" width={54} height={54} />
                  <span className="home-brand__copy"><strong>صيدليات البنداري</strong><span>رعاية من القلب منذ 1980</span></span>
                </a>
                <p>صحتك أمانة، ورعايتك من القلب.</p>
                <a className="home-footer__phone" href="tel:01200400094">012 0040 0094</a>
              </div>
              <div className="home-footer__bottom"><span>© صيدليات البنداري</span><CarbonLink href="/store">المتجر والفروع</CarbonLink><CarbonLink href="mailto:info@bendaryph.com">راسلنا</CarbonLink></div>
            </Column>
          </Grid>
        </footer>
      </div>
    </Theme>
  )
}
