import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import SiteFooter from '../components/layout/SiteFooter';
import ScrollToTop from '../components/layout/ScrollToTop';
import About from '../pages/About';
import StartProject from '../pages/StartProject';
import Contact from '../pages/Contact';
import { resolveIntent } from '../utils/authIntent';
import { AuthProvider } from '../context/AuthContext';
import api from '../utils/api';

vi.mock('../utils/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  }
}));

describe('Public Journeys, Footer & Support Contact', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolveIntent only permits safe intent keys and blocks external URLs', () => {
    expect(resolveIntent('project', 'client')).toBe('/start/project');
    expect(resolveIntent('profile', 'freelancer')).toBe('/start/profile');
    expect(resolveIntent('https://evil.com', 'client')).toBe('/client/dashboard');
    expect(resolveIntent('//evil.com', 'freelancer')).toBe('/freelancer/dashboard');
  });

  it('SiteFooter renders real non-placeholder destinations', () => {
    render(
      <MemoryRouter>
        <SiteFooter />
      </MemoryRouter>
    );

    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThan(8);
    for (const link of links) {
      const href = link.getAttribute('href');
      expect(href).toBeTruthy();
      expect(href).not.toBe('#');
    }
    expect(screen.getByRole('link', { name: 'Browse Projects' })).toHaveAttribute('href', '/marketplace');
    expect(screen.getByRole('link', { name: 'Contact Support' })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('link', { name: 'Post a Project' })).toHaveAttribute('href', '/start/project');
  });

  it('StartProject shows role explanation for freelancer without auto-switching role', async () => {
    api.get.mockResolvedValue({
      success: true,
      user: { _id: 'f1', role: 'freelancer', isEmailVerified: true }
    });

    render(
      <MemoryRouter initialEntries={['/start/project']}>
        <AuthProvider>
          <Routes>
            <Route path="/start/project" element={<StartProject />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Client account required to post a project')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Browse Projects' })).toHaveAttribute('href', '/marketplace');
    });
  });

  it('Contact submits ticket and preserves fields on network error for retry', async () => {
    api.get.mockRejectedValue({ status: 401 });
    api.post
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ success: true, data: { ticketId: 'IND-1234ABCD', status: 'open' } });

    render(
      <MemoryRouter>
        <AuthProvider>
          <Contact />
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Your Name'), { target: { value: 'Vipin' } });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'vipin@gmail.com' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Escrow question' } });
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Testing support ticket retry behavior cleanly.' } });

    fireEvent.click(screen.getByRole('button', { name: /send support request/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Network error');
      expect(screen.getByLabelText('Subject')).toHaveValue('Escrow question');
    });

    fireEvent.click(screen.getByRole('button', { name: /retry submit/i }));
    await waitFor(() => {
      expect(screen.getByText('IND-1234ABCD')).toBeInTheDocument();
      expect(screen.getByText('Support ticket created')).toBeInTheDocument();
    });
  });

  it('About page renders PublicLayout, 3D milestone illustration, demo disclosure, founder links, and real CTAs', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <About />
      </MemoryRouter>
    );

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    const heroImg = screen.getByRole('img', {
      name: /A client and developer plan their next milestone at a board with the IndGig logo\./i
    });
    expect(heroImg).toHaveAttribute('src', '/images/indgig-milestone-team.png');
    expect(heroImg).toHaveAttribute('width', '1024');
    expect(heroImg).toHaveAttribute('height', '576');
    expect(screen.getByText(/Planning the next milestone together\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /See workflow/i })).toHaveAttribute('href', '/how-it-works');

    expect(screen.getByText(/Demo payments/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Payment details/i })).toHaveAttribute('href', '/payment-info');
    expect(screen.getByRole('link', { name: /How milestones work/i })).toHaveAttribute('href', '/how-it-works#milestones');

    const links = screen.getAllByRole('link');
    for (const link of links) {
      const href = link.getAttribute('href');
      expect(href).toBeTruthy();
      expect(href).not.toBe('#');
    }

    expect(screen.getByRole('link', { name: /^View portfolio/i })).toHaveAttribute('href', 'https://vipingupta-portfolio.netlify.app/');
    expect(screen.getByRole('link', { name: /^View profile/i })).toHaveAttribute('href', 'https://abhinandan.sites.tab.bot/');
    expect(screen.getAllByRole('link', { name: /Post a Project/i })[0]).toHaveAttribute('href', '/start/project');
    expect(screen.getAllByRole('link', { name: /Browse Projects/i })[0]).toHaveAttribute('href', '/marketplace');
    expect(screen.getAllByRole('link', { name: /Contact Support/i })[0]).toHaveAttribute('href', '/contact');
  });

  it('ScrollToTop resets scroll to (0, 0) on route navigation without hash', () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Link to="/about">Go to About</Link>
      </MemoryRouter>
    );

    expect(scrollSpy).toHaveBeenCalledWith(0, 0);
    scrollSpy.mockClear();

    fireEvent.click(screen.getByRole('link', { name: 'Go to About' }));
    expect(scrollSpy).toHaveBeenCalledWith(0, 0);
    scrollSpy.mockRestore();
  });
});
