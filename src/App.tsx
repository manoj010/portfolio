import { Navbar } from './components/layout/Navbar';
import { Hero } from './components/sections/Hero';
import { About } from './components/sections/About';
import { Skills } from './components/sections/Skills';
import { Experience } from './components/sections/Experience';
import { Projects } from './components/sections/Projects';
import { DownloadableApps } from './components/sections/DownloadableApps';
import { Contact, Footer } from './components/layout/Footer';
import { BlogPostPage } from './components/pages/BlogPostPage';
import { ExtraBlogListPage } from './ExtraBlogListPage';
import { ExtraBlogPostPage } from './ExtraBlogPostPage';
import { ExtraBlogTeaser } from './ExtraBlogTeaser';
import { motion, useScroll, useSpring } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';

type Route =
  | { name: 'home' }
  | { name: 'blog-list' }
  | { name: 'blog-post'; slug: string };

function App() {
  const [pathname, setPathname] = useState(window.location.pathname);
  const [hash, setHash] = useState(window.location.hash);
  // Bumped on every in-app navigation so same-path links (e.g. /blog?page=3 -> /blog) remount the page.
  const [navigationKey, setNavigationKey] = useState(0);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });
  const route = useMemo<Route>(() => {
    const blogPostMatch = pathname.match(/^\/blog\/([^/]+)$/);

    if (pathname === '/blog') {
      return { name: 'blog-list' };
    }

    if (blogPostMatch?.[1]) {
      return { name: 'blog-post', slug: blogPostMatch[1] };
    }

    return { name: 'home' };
  }, [pathname]);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
      setHash(window.location.hash);
      setNavigationKey((key) => key + 1);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href]');

      if (!anchor || anchor.target || anchor.host !== window.location.host) {
        return;
      }

      const url = new URL(anchor.href);

      if (url.pathname === '/' || url.pathname.startsWith('/blog')) {
        event.preventDefault();
        window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
        setPathname(url.pathname);
        setHash(url.hash);
        setNavigationKey((key) => key + 1);

        if (url.hash) {
          document.querySelector(url.hash)?.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  useEffect(() => {
    if (route.name === 'home' && hash) {
      const target = document.querySelector(hash);
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hash, route.name]);

  return (
    <div className="relative">
      {/* Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-primary z-[60] origin-left"
        style={{ scaleX }}
      />

      <Navbar pathname={pathname} />
      
      {route.name === 'blog-list' ? (
        <ExtraBlogListPage key={navigationKey} />
      ) : route.name === 'blog-post' ? (
        route.slug === 'ai-model-collapse' ? (
          <ExtraBlogPostPage slug={route.slug} />
        ) : (
          <BlogPostPage slug={route.slug} />
        )
      ) : (
        <main>
          <Hero />
          <About />
          <Skills />
          <Experience />
          <Projects />
          <DownloadableApps />
          <ExtraBlogTeaser />
          <Contact />
        </main>
      )}

      <Footer />
    </div>
  );
}

export default App;
