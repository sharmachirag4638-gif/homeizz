import Nav from '@/components/Nav';

export default function DesignerLoading() {
  return (
    <>
      <Nav />
      <div className="profile-pg" aria-busy="true" aria-label="Loading studio profile">
        <div className="prof-cover">
          <div className="pc-in">
            <div className="skel skel-light" style={{ width: 112, height: 112, borderRadius: '50%' }} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <div className="skel skel-light" style={{ width: 280, maxWidth: '80%', height: 34 }} />
              <div className="skel skel-light" style={{ width: 200, maxWidth: '60%', height: 15, marginTop: 14 }} />
            </div>
          </div>
        </div>
        <div className="prof-body">
          <div className="skel-card" style={{ padding: 28 }}>
            <div className="skel" style={{ width: '40%', height: 22 }} />
            <div className="skel" style={{ width: '100%', height: 14, marginTop: 20 }} />
            <div className="skel" style={{ width: '94%', height: 14, marginTop: 10 }} />
            <div className="skel" style={{ width: '70%', height: 14, marginTop: 10 }} />
          </div>
          <div className="skel-card" style={{ padding: 22, height: 'fit-content' }}>
            <div className="skel" style={{ width: '55%', height: 18 }} />
            <div className="skel" style={{ width: '100%', height: 44, marginTop: 18, borderRadius: 10 }} />
          </div>
        </div>
      </div>
    </>
  );
}
