import Nav from '@/components/Nav';

export default function BrowseLoading() {
  return (
    <>
      <Nav />
      <div className="browse-page" aria-busy="true" aria-label="Loading studios">
        <div className="browse-hd">
          <div className="browse-hd-inner">
            <div className="skel skel-light" style={{ width: 320, maxWidth: '80%', height: 34 }} />
            <div className="skel skel-light" style={{ width: 440, maxWidth: '90%', height: 16, marginTop: 14 }} />
          </div>
        </div>
        <div className="browse-body">
          <div className="cgrid">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <div key={i} className="skel-card">
                <div className="skel" style={{ height: 210, borderRadius: 0 }} />
                <div style={{ padding: '18px 20px 20px' }}>
                  <div className="skel" style={{ width: '38%', height: 11 }} />
                  <div className="skel" style={{ width: '82%', height: 20, marginTop: 10 }} />
                  <div className="skel" style={{ width: '55%', height: 13, marginTop: 12 }} />
                  <div className="skel" style={{ width: '44%', height: 16, marginTop: 18 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
