import Nav from '@/components/Nav';

export default function ListingLoading() {
  return (
    <>
      <Nav />
      <div className="det-pg" aria-busy="true" aria-label="Loading listing">
        <div className="skel" style={{ height: 420, borderRadius: 0 }} />
        <div className="det-lay">
          <div>
            <div className="skel" style={{ width: '70%', height: 34 }} />
            <div className="skel" style={{ width: '45%', height: 15, marginTop: 16 }} />
            <div className="skel" style={{ width: '100%', height: 14, marginTop: 30 }} />
            <div className="skel" style={{ width: '92%', height: 14, marginTop: 10 }} />
            <div className="skel" style={{ width: '64%', height: 14, marginTop: 10 }} />
          </div>
          <div className="skel-card" style={{ padding: 26, height: 'fit-content' }}>
            <div className="skel" style={{ width: '50%', height: 30 }} />
            <div className="skel" style={{ width: '100%', height: 46, marginTop: 22, borderRadius: 10 }} />
            <div className="skel" style={{ width: '100%', height: 46, marginTop: 10, borderRadius: 10 }} />
          </div>
        </div>
      </div>
    </>
  );
}
