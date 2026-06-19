import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Row, Col, Form, Button, Card, InputGroup } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { listArticlesThunk, deleteArticleThunk } from '../store/slices/articleSlice';

export default function History() {
  const dispatch = useDispatch();
  const { items, total } = useSelector((s) => s.articles);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 12;

  const fetchList = async () => {
    setLoading(true);
    try {
      await dispatch(listArticlesThunk({
        q,
        status: status === 'all' ? undefined : status,
        page,
        limit,
      })).unwrap();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchList(); /* eslint-disable-next-line */ }, [page, status]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchList();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this article?')) return;
    try {
      await dispatch(deleteArticleThunk(id)).unwrap();
      toast.success('Deleted.');
    } catch {
      toast.error('Could not delete.');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  // Reusable inline style for text clamping
  const clampText = (lines) => ({
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden'
  });

  return (
    <div className="container-fluid py-4">
      {/* Header Section */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div className="mb-3 mb-md-0">
          <h1 className="fw-bold mb-1" style={{ fontSize: '2rem' }}>Article history</h1>
          <p className="text-muted mb-0">{total} article{total === 1 ? '' : 's'} total.</p>
        </div>
        <Link to="/generate">
          <Button variant="primary" className="d-flex align-items-center rounded px-4 py-2 shadow-sm">
            <i className="bi bi-stars me-2" /> New article
          </Button>
        </Link>
      </div>

      {/* Search and Filter Section */}
      <Form onSubmit={handleSearch} className="mb-4">
        <Row className="g-3">
          <Col md={8}>
            <div className="d-flex gap-2">
              {/* FIXED SEARCH BOX - Using InputGroup (No Overlap Guarantee) */}
              <InputGroup className="shadow-sm flex-grow-1">
                <InputGroup.Text className="bg-white border-light-subtle border-end-0">
                  <i className="bi bi-search text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-light-subtle border-start-0 ps-0"
                  style={{ paddingTop: '10px', paddingBottom: '10px' }} 
                  placeholder="Search by title or keyword…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </InputGroup>
              
              {/* Search Button */}
              <Button 
                type="submit" 
                variant="primary" 
                className="px-4 shadow-sm fw-medium"
              >
                Search
              </Button>
            </div>
          </Col>
          <Col md={4}>
            {/* Filter Dropdown */}
            <Form.Select 
              className="shadow-sm h-100 border-light-subtle text-muted" 
              style={{ paddingTop: '10px', paddingBottom: '10px' }}
              value={status} 
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            >
              <option value="all">All statuses</option>
              <option value="draft">Drafts</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </Form.Select>
          </Col>
        </Row>
      </Form>

      {/* Main Content Area */}
      {loading ? (
        <Row className="g-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Col xs={12} sm={6} lg={4} key={i}>
              <div className="bg-light rounded placeholder-wave shadow-sm w-100" style={{ height: 180 }} />
            </Col>
          ))}
        </Row>
      ) : items.length === 0 ? (
        <div className="text-center py-5 my-4 bg-white border rounded shadow-sm">
          <i className="bi bi-journal-text text-muted mb-3 d-block" style={{ fontSize: '3.5rem' }} />
          <h4 className="fw-semibold text-dark">No articles found</h4>
          <p className="text-muted mb-4">Try adjusting your search or generate a brand new article.</p>
          <Link to="/generate">
            <Button variant="primary" className="px-4 py-2 rounded shadow-sm">
              Generate article
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <Row className="g-4">
            {items.map((a) => (
              <Col xs={12} sm={6} lg={4} key={a._id}>
                <Card className="h-100 shadow-sm border-0 transition-hover" style={{ transition: 'transform 0.2s ease-in-out' }}>
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <span className={`badge rounded bg-${a.status === 'completed' ? 'success' : a.status === 'archived' ? 'secondary' : 'warning'}-subtle text-${a.status === 'completed' ? 'success' : a.status === 'archived' ? 'secondary' : 'dark'}`}>
                        {a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                      </span>
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-muted link-danger"
                        onClick={() => handleDelete(a._id)}
                        title="Delete"
                      >
                        <i className="bi bi-trash fs-5" />
                      </Button>
                    </div>
                    
                    <Link to={`/articles/${a._id}`} className="text-decoration-none text-dark flex-grow-1">
                      <h3 className="h6 fw-bold mb-2" style={clampText(2)}>
                        {a.title || 'Untitled'}
                      </h3>
                      {a.metaDescription && (
                        <p className="text-muted small mb-3" style={clampText(3)}>
                          {a.metaDescription}
                        </p>
                      )}
                    </Link>

                    <div className="d-flex justify-content-between align-items-center mt-auto pt-3 border-top">
                      <div className="d-flex gap-2 flex-wrap">
                        <span className="badge border border-secondary text-secondary bg-white">
                          SEO {a.seoScore || 0}
                        </span>
                        <span className="badge border border-info text-info bg-white">
                          AI {a.aiScoreAfter ?? '—'}%
                        </span>
                      </div>
                      <span className="text-muted small fw-medium">
                        <i className="bi bi-file-text me-1" />{a.wordCount || 0}w
                      </span>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-3 mt-5">
              <Button
                variant="outline-secondary"
                size="sm"
                className="px-3 rounded"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <i className="bi bi-chevron-left me-1" /> Prev
              </Button>
              <span className="text-muted small fw-medium">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline-secondary"
                size="sm"
                className="px-3 rounded"
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <i className="bi bi-chevron-right ms-1" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}