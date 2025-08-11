import pytest
from backend.app import app as flask_app
from io import BytesIO
from PyPDF2 import PdfWriter

@pytest.fixture
def app():
    """Create and configure a new app instance for each test."""
    # The app is already created, we can just use it
    yield flask_app

@pytest.fixture
def client(app):
    """A test client for the app."""
    return app.test_client()

@pytest.fixture(autouse=True)
def clear_rate_limiter_and_cache():
    """A fixture to clear the rate limiter and cache before each test."""
    from backend.app import rate_limit_tracker, analysis_cache
    rate_limit_tracker.clear()
    analysis_cache.clear()

def create_dummy_pdf():
    """Creates a simple, one-page, blank PDF in memory."""
    writer = PdfWriter()
    writer.add_blank_page(width=8.5 * 72, height=11 * 72) # Standard letter size

    pdf_bytes = BytesIO()
    writer.write(pdf_bytes)
    pdf_bytes.seek(0)
    return pdf_bytes

def test_health_check(client):
    """Test the health check endpoint."""
    response = client.get('/api/health')
    assert response.status_code == 200
    assert response.json == {"status": "ok"}

def test_analyze_success(client):
    """Test a successful call to the /api/analyze endpoint."""
    dummy_pdf = create_dummy_pdf()
    job_description = "We are looking for a skilled software engineer."

    data = {
        'cv': (dummy_pdf, 'test_cv.pdf'),
        'job_description': job_description
    }

    response = client.post('/api/analyze', data=data, content_type='multipart/form-data')

    assert response.status_code == 200
    json_data = response.get_json()
    assert 'overall_score' in json_data
    assert 'summary' in json_data
    assert 'strengths' in json_data
    assert 'weaknesses' in json_data
    assert 'extracted_skills' in json_data
    assert 'suggestions' in json_data
    assert json_data['cache_status'] == 'miss' # First call should be a cache miss

def test_analyze_cache_hit(client):
    """Test that a second, identical call results in a cache hit."""
    dummy_pdf = create_dummy_pdf()
    job_description = "A job requiring specific skills for caching test."

    data = {
        'cv': (dummy_pdf, 'test_cv_cache.pdf'),
        'job_description': job_description
    }

    # First call - should be a miss
    response1 = client.post('/api/analyze', data=data, content_type='multipart/form-data')
    assert response1.status_code == 200
    assert response1.get_json()['cache_status'] == 'miss'

    # For the second call, we need a new file-like object
    dummy_pdf_2 = create_dummy_pdf()
    data_2 = {
        'cv': (dummy_pdf_2, 'test_cv_cache.pdf'),
        'job_description': job_description
    }

    # Second call - should be a hit
    response2 = client.post('/api/analyze', data=data_2, content_type='multipart/form-data')
    assert response2.status_code == 200
    assert response2.get_json()['cache_status'] == 'hit'


def test_analyze_missing_cv(client):
    """Test the endpoint's response when the CV file is missing."""
    job_description = "A job description without a CV."
    data = {
        'job_description': job_description
    }

    response = client.post('/api/analyze', data=data, content_type='multipart/form-data')

    assert response.status_code == 400
    assert response.get_json()['error'] == 'No CV file provided'

def test_analyze_missing_job_description(client):
    """Test the endpoint's response when the job description is missing."""
    dummy_pdf = create_dummy_pdf()
    data = {
        'cv': (dummy_pdf, 'test_cv.pdf')
    }

    response = client.post('/api/analyze', data=data, content_type='multipart/form-data')

    assert response.status_code == 400
    assert response.get_json()['error'] == 'No job description provided'

def test_analyze_not_a_pdf(client):
    """Test the endpoint's response when the uploaded file is not a PDF."""
    not_a_pdf = BytesIO(b"this is not a pdf")
    job_description = "A job description."
    data = {
        'cv': (not_a_pdf, 'test.txt'),
        'job_description': job_description
    }

    response = client.post('/api/analyze', data=data, content_type='multipart/form-data')

    assert response.status_code == 400
    assert response.get_json()['error'] == 'Please upload a PDF file'
