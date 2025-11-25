import Onboarding from './pages/Onboarding';
import Farmacias from './pages/Farmacias';
import Medicamentos from './pages/Medicamentos';
import Historial from './pages/Historial';
import AdminFarmacias from './pages/AdminFarmacias';
import AdminDashboard from './pages/AdminDashboard';
import AdminMedicamentos from './pages/AdminMedicamentos';
import AdminStock from './pages/AdminStock';
import GerenciaDashboard from './pages/GerenciaDashboard';
import GerenciaFarmacias from './pages/GerenciaFarmacias';
import GerenciaMedicamentos from './pages/GerenciaMedicamentos';
import GerenciaStock from './pages/GerenciaStock';
import GerenciaFarmaciaDetalle from './pages/GerenciaFarmaciaDetalle';
import Perfil from './pages/Perfil';
import MiFarmacia from './pages/MiFarmacia';
import MiFarmaciaStock from './pages/MiFarmaciaStock';
import MiFarmaciaQR from './pages/MiFarmaciaQR';
import FarmaciaPublica from './pages/FarmaciaPublica';
import MaterialMarketing from './pages/MaterialMarketing';
import LandingPage from './pages/LandingPage';
import AdminPharmacyLeads from './pages/AdminPharmacyLeads';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Onboarding": Onboarding,
    "Farmacias": Farmacias,
    "Medicamentos": Medicamentos,
    "Historial": Historial,
    "AdminFarmacias": AdminFarmacias,
    "AdminDashboard": AdminDashboard,
    "AdminMedicamentos": AdminMedicamentos,
    "AdminStock": AdminStock,
    "GerenciaDashboard": GerenciaDashboard,
    "GerenciaFarmacias": GerenciaFarmacias,
    "GerenciaMedicamentos": GerenciaMedicamentos,
    "GerenciaStock": GerenciaStock,
    "GerenciaFarmaciaDetalle": GerenciaFarmaciaDetalle,
    "Perfil": Perfil,
    "MiFarmacia": MiFarmacia,
    "MiFarmaciaStock": MiFarmaciaStock,
    "MiFarmaciaQR": MiFarmaciaQR,
    "FarmaciaPublica": FarmaciaPublica,
    "MaterialMarketing": MaterialMarketing,
    "LandingPage": LandingPage,
    "AdminPharmacyLeads": AdminPharmacyLeads,
}

export const pagesConfig = {
    mainPage: "LandingPage",
    Pages: PAGES,
    Layout: __Layout,
};