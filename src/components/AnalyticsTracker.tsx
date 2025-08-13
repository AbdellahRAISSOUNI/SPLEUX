'use client';

import { useEffect } from 'react';
import { trackPageView, trackButtonClick, trackLinkClick, trackFormSubmit, trackSectionView } from '@/lib/analytics';

export function AnalyticsTracker() {
  useEffect(() => {
    // Track initial page view (only once per session)
    const sessionKey = `pageview_${window.location.pathname}_${Date.now()}`;
    if (!sessionStorage.getItem(sessionKey)) {
      trackPageView();
      sessionStorage.setItem(sessionKey, 'tracked');
    }

    // Track button clicks (with debouncing to avoid spam)
    let lastClickTime = 0;
    const handleClick = (event: MouseEvent) => {
      const now = Date.now();
      if (now - lastClickTime < 1000) return; // Debounce: 1 second between clicks
      
      const target = event.target as HTMLElement;
      
      // Track button clicks
      if (target.tagName === 'BUTTON' || target.closest('button')) {
        const button = target.tagName === 'BUTTON' ? target : target.closest('button');
        const buttonText = button?.textContent?.trim() || 'Unknown Button';
        
        // Only track meaningful button clicks (ignore system buttons)
        if (buttonText && buttonText !== 'Unknown Button' && buttonText.length > 1) {
          trackButtonClick(buttonText);
          lastClickTime = now;
        }
      }

      // Track link clicks
      if (target.tagName === 'A' || target.closest('a')) {
        const link = target.tagName === 'A' ? target as HTMLAnchorElement : target.closest('a') as HTMLAnchorElement;
        const linkText = link?.textContent?.trim() || link?.getAttribute('aria-label') || 'External Link';
        const linkUrl = link?.href;
        
        // Only track meaningful external links
        if (linkUrl && (linkUrl.startsWith('http') || linkUrl.startsWith('mailto:') || linkUrl.startsWith('tel:'))) {
          trackLinkClick(linkUrl, linkText);
          lastClickTime = now;
        }
      }
    };

    // Track form submissions
    const handleSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement;
      const formName = form.getAttribute('name') || form.id || form.getAttribute('data-form-name') || 'Contact Form';
      trackFormSubmit(formName);
    };

    // Track section views using Intersection Observer (only once per session per section)
    const viewedSections = new Set(JSON.parse(sessionStorage.getItem('viewedSections') || '[]'));
    
    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const sectionName = entry.target.getAttribute('data-section') || 
                             entry.target.id || 
                             'Unknown Section';
          
          // Only track if we haven't seen this section in this session
          if (!viewedSections.has(sectionName) && sectionName !== 'Unknown Section') {
            trackSectionView(sectionName);
            viewedSections.add(sectionName);
            sessionStorage.setItem('viewedSections', JSON.stringify([...viewedSections]));
          }
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, {
      threshold: 0.6, // Trigger when 60% of the section is visible
      rootMargin: '-50px' // Only trigger when section is well within viewport
    });

    // Observe sections with data-section attributes
    const sections = document.querySelectorAll('[data-section]');
    sections.forEach(section => observer.observe(section));

    // Add event listeners
    document.addEventListener('click', handleClick);
    document.addEventListener('submit', handleSubmit);

    // Cleanup
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('submit', handleSubmit);
      observer.disconnect();
    };
  }, []);

  return null; // This component doesn't render anything
}