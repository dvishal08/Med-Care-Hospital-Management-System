import React from 'react';
import { useNavigate } from 'react-router-dom';
import MediverseApp from '../../mediverse/App';

const ScanForMedPage = () => {
  const navigate = useNavigate();

  return (
    <div className="w-full min-h-screen bg-[#050919] text-white">
      <MediverseApp onBackToMedcare={() => navigate('/login')} />
    </div>
  );
};

export default ScanForMedPage;
