import {Link,Navigate,useLocation} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import {MainLayout} from './layout';

export default function ProtectedRoute({children,requireAdmin=false,requireAuth=true}){
  const {isAuthenticated,isAdmin,isLoading}=useAuth();
  const location=useLocation();
  if(isLoading)return <MainLayout><p className="loading-screen" role="status">Checking your account…</p></MainLayout>;
  if((requireAuth||requireAdmin)&&!isAuthenticated) return <Navigate to="/login" replace state={{from:location}}/>;
  if(requireAdmin&&!isAdmin) return <MainLayout><section className="section container"><h1>Teacher access required</h1><Link to="/">Return to lessons</Link></section></MainLayout>;
  return children;
}
