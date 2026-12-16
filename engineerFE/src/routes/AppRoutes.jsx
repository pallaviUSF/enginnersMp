import { Routes, Route } from 'react-router-dom'
import Home from '../pages/Home'
import ServicesPage from '../pages/ServicesPage'
import ServiceDetailPage from '../pages/ServiceDetailPage'
import OpenProjectsPage from '../pages/OpenProjectsPage'
import ProjectDetailPage from '../pages/ProjectDetailPage'
import ProjectTemplatesPage from '../pages/ProjectTemplatesPage'
import FirmsPage from '../pages/FirmsPage'
import CaseStudiesPage from '../pages/CaseStudiesPage'
import CommunityPage from '../pages/CommunityPage'
import LegalPage from '../pages/LegalPage'
import PaymentProtectionPage from '../pages/PaymentProtectionPage'
import EngineerPublicProfilePage from '../pages/EngineerPublicProfilePage'
import EngineerDirectoryPage from '../pages/EngineerDirectoryPage'
import HowItWorksPage from '../pages/HowItWorksPage'
import ForEngineersPage from '../pages/ForEngineersPage'
import OfficesPage from '../pages/OfficesPage'
import PostProjectPage from '../pages/PostProjectPage'
import LoginPage from '../pages/LoginPage'
import SignupPage from '../pages/SignupPage'
import VerifyEmailPage from '../pages/VerifyEmailPage'
import ResendVerificationPage from '../pages/ResendVerificationPage'
import ForgotPasswordPage from '../pages/ForgotPasswordPage'
import ResetPasswordPage from '../pages/ResetPasswordPage'
import ChangePasswordPage from '../pages/ChangePasswordPage'
import ProfilePage from '../pages/ProfilePage'
import DashboardPage from '../pages/DashboardPage'
import VendorDashboardPage from '../pages/VendorDashboardPage'
import VendorProposalsPage from '../pages/VendorProposalsPage'
import ProjectProposalsPage from '../pages/ProjectProposalsPage'
import AdminLoginPage from '../pages/admin/AdminLoginPage'
import AdminLayout from '../pages/admin/AdminLayout'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage'
import AdminUsersPage from '../pages/admin/AdminUsersPage'
import AdminProjectsPage from '../pages/admin/AdminProjectsPage'
import AdminProjectTypesPage from '../pages/admin/AdminProjectTypesPage'
import AdminProjectTemplatesPage from '../pages/admin/AdminProjectTemplatesPage'
import AdminProjectFaqsPage from '../pages/admin/AdminProjectFaqsPage'
import AdminEngineerProfilesPage from '../pages/admin/AdminEngineerProfilesPage'
import AdminProfilePage from '../pages/admin/AdminProfilePage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/services/inspection" element={<ServiceDetailPage />} />
      <Route path="/services/:category" element={<ServiceDetailPage />} />
      <Route path="/find-engineers" element={<EngineerDirectoryPage />} />
      <Route path="/find-engineers/*" element={<EngineerDirectoryPage />} />
      <Route path="/search" element={<ServicesPage />} />
      <Route path="/payment-protection" element={<PaymentProtectionPage />} />
      <Route path="/engineers/:slug" element={<EngineerPublicProfilePage />} />

      <Route path="/projects" element={<OpenProjectsPage />} />
      <Route path="/projects/templates" element={<ProjectTemplatesPage />} />
      <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
      <Route path="/teams/builder" element={<ProjectTemplatesPage />} />

      <Route path="/firms" element={<FirmsPage />} />
      <Route path="/firms-teams" element={<FirmsPage />} />
      <Route path="/firms/teams" element={<FirmsPage />} />
      <Route path="/enterprise" element={<FirmsPage />} />

      <Route path="/case-studies" element={<CaseStudiesPage />} />
      <Route path="/consultations" element={<ServiceDetailPage />} />
      <Route path="/community" element={<CommunityPage />} />
      <Route path="/standards" element={<ProjectTemplatesPage />} />
      <Route path="/standards/*" element={<ProjectTemplatesPage />} />
      <Route path="/software" element={<ServicesPage />} />
      <Route path="/software/*" element={<ServicesPage />} />
      <Route path="/industries/*" element={<ServicesPage />} />

      <Route path="/legal/terms" element={<LegalPage />} />
      <Route path="/terms" element={<LegalPage />} />
      <Route path="/legal/privacy" element={<LegalPage />} />
      <Route path="/privacy" element={<LegalPage />} />
      <Route path="/legal/cookies" element={<LegalPage />} />
      <Route path="/cookies" element={<LegalPage />} />
      <Route path="/legal/professional-disclaimer" element={<LegalPage />} />
      <Route path="/professional-disclaimer" element={<LegalPage />} />
      <Route path="/accessibility" element={<LegalPage />} />

      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/for-engineers" element={<ForEngineersPage />} />
      <Route path="/offices" element={<OfficesPage />} />
      <Route path="/post-project" element={<PostProjectPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/resend-verification" element={<ResendVerificationPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/dashboard/projects/:projectId/proposals" element={<ProjectProposalsPage />} />
      <Route path="/vendor/dashboard" element={<VendorDashboardPage />} />
      <Route path="/vendor/proposals" element={<VendorProposalsPage />} />
      <Route path="/admin" element={<AdminLoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin/dashboard" element={<AdminLayout><AdminDashboardPage /></AdminLayout>} />
      <Route path="/admin/users" element={<AdminLayout><AdminUsersPage /></AdminLayout>} />
      <Route path="/admin/projects" element={<AdminLayout><AdminProjectsPage /></AdminLayout>} />
      <Route path="/admin/project-types" element={<AdminLayout><AdminProjectTypesPage /></AdminLayout>} />
      <Route path="/admin/project-templates" element={<AdminLayout><AdminProjectTemplatesPage /></AdminLayout>} />
      <Route path="/admin/project-faqs" element={<AdminLayout><AdminProjectFaqsPage /></AdminLayout>} />
      <Route path="/admin/engineer-profiles" element={<AdminLayout><AdminEngineerProfilesPage /></AdminLayout>} />
      <Route path="/admin/profile" element={<AdminLayout><AdminProfilePage /></AdminLayout>} />
    </Routes>
  )
}
