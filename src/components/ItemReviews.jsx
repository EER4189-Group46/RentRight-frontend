import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Star, CheckCircle2, AlertCircle, RefreshCw, Send, LogIn, ShieldCheck, Calendar } from 'lucide-react';

// Keep in sync with backend validateReview (validate.middleware.js)
const COMMENT_MIN = 10;
const COMMENT_MAX = 1000;
const RATING_LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '');

function StarRow({ value, size = 'w-4 h-4' }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${star <= Math.round(value) ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`}
        />
      ))}
    </div>
  );
}

/**
 * FR-6.7: Rating & Reviews section for the item details page.
 * - Shows the rating summary and all reviews (public).
 * - Shows a review form to renters with a completed, not-yet-reviewed rental of this item.
 */
export default function ItemReviews({ item, onNavigate }) {
  const { user, token, isAuthenticated } = useAuth();
  const itemId = item.id;
  const isOwner = user?.id === item.provider_id;
  const isRenter = user?.role === 'renter';

  const [data, setData] = useState({ summary: null, reviews: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [eligibility, setEligibility] = useState(null);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [rentalId, setRentalId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`/api/items/${itemId}/reviews`);
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setLoadError(json.message || 'Failed to load reviews');
      }
    } catch (err) {
      setLoadError(err.message || 'Network error loading reviews');
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  const fetchEligibility = useCallback(async () => {
    if (!token || !isRenter || isOwner) {
      setEligibility(null);
      return;
    }
    try {
      const res = await fetch(`/api/items/${itemId}/reviews/eligibility`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success && json.data) {
        setEligibility(json.data);
        const first = json.data.eligible_rentals?.[0];
        setRentalId(first ? String(first.rental_request_id) : '');
      } else {
        setEligibility(null);
      }
    } catch {
      setEligibility(null);
    }
  }, [itemId, token, isRenter, isOwner]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    fetchEligibility();
  }, [fetchEligibility]);

  const validate = () => {
    const errors = {};
    if (!rentalId) errors.rental_request_id = 'Please select the rental you are reviewing.';
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Please select a rating between 1 and 5 stars.';
    const text = comment.trim();
    if (!text) errors.comment = 'Please write a short review.';
    else if (text.length < COMMENT_MIN) errors.comment = `Review must be at least ${COMMENT_MIN} characters long.`;
    else if (text.length > COMMENT_MAX) errors.comment = `Review cannot exceed ${COMMENT_MAX} characters.`;
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/items/${itemId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rental_request_id: Number(rentalId),
          rating,
          comment: comment.trim(),
        }),
      });
      const json = await res.json();
      if (!json.success) {
        if (json.errors) setFieldErrors(json.errors);
        throw new Error(json.message || 'Failed to submit review');
      }

      setSuccessMsg(json.message || 'Your review has been submitted.');
      setRating(0);
      setComment('');
      setFieldErrors({});
      await Promise.all([fetchReviews(), fetchEligibility()]);
    } catch (err) {
      setFormError(err.message || 'Error submitting review');
    } finally {
      setSubmitting(false);
    }
  };

  const summary = data.summary || { review_count: 0, average_rating: 0, distribution: {} };
  const reviewCount = summary.review_count;
  const displayRating = hoverRating || rating;
  const commentLength = comment.trim().length;

  const renderFormArea = () => {
    if (isOwner) return null;

    if (!isAuthenticated) {
      return (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Rented this item? Sign in as a renter to share your experience.
          </p>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('login')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" /> Sign In to Review
          </button>
        </div>
      );
    }

    if (!isRenter || !eligibility) return null;

    if (!eligibility.can_review) {
      return (
        <div className="space-y-3">
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {eligibility.reason && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{eligibility.reason}</span>
            </div>
          )}
        </div>
      );
    }

    const rentals = eligibility.eligible_rentals;

    return (
      <form
        onSubmit={handleSubmit}
        noValidate
        className="p-4 sm:p-5 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-4"
      >
        <div>
          <h4 className="text-sm font-bold text-slate-900">Rate &amp; review this item</h4>
          <p className="text-xs text-slate-500 mt-0.5">Your rental is complete. Tell other renters how it went.</p>
        </div>

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {formError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Rental selection */}
        <div>
          <label htmlFor="review-rental" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            Rental
          </label>
          {rentals.length === 1 ? (
            <p className="text-xs text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formatDate(rentals[0].start_date)} – {formatDate(rentals[0].end_date)}
            </p>
          ) : (
            <select
              id="review-rental"
              value={rentalId}
              onChange={(e) => setRentalId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              {rentals.map((r) => (
                <option key={r.rental_request_id} value={r.rental_request_id}>
                  {formatDate(r.start_date)} – {formatDate(r.end_date)}
                </option>
              ))}
            </select>
          )}
          {fieldErrors.rental_request_id && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.rental_request_id}</p>
          )}
        </div>

        {/* Star rating picker */}
        <div>
          <span id="review-rating-label" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            Your rating
          </span>
          <div className="flex items-center gap-3">
            <div
              role="radiogroup"
              aria-labelledby="review-rating-label"
              className="flex items-center gap-1"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} star${star > 1 ? 's' : ''} – ${RATING_LABELS[star]}`}
                  onClick={() => {
                    setRating(star);
                    setFieldErrors((fe) => ({ ...fe, rating: undefined }));
                  }}
                  onMouseEnter={() => setHoverRating(star)}
                  className="p-1 rounded-lg hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                >
                  <Star
                    className={`w-7 h-7 transition ${
                      star <= displayRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            {displayRating > 0 && (
              <span className="text-xs font-semibold text-slate-700">{RATING_LABELS[displayRating]}</span>
            )}
          </div>
          {fieldErrors.rating && <p className="text-xs text-red-600 mt-1">{fieldErrors.rating}</p>}
        </div>

        {/* Written review */}
        <div>
          <label htmlFor="review-comment" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
            Your review
          </label>
          <textarea
            id="review-comment"
            rows={4}
            maxLength={COMMENT_MAX}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (fieldErrors.comment) setFieldErrors((fe) => ({ ...fe, comment: undefined }));
            }}
            placeholder="How was the item's condition, the pickup and return, and the provider?"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-y"
          />
          <div className="flex items-start justify-between gap-2 mt-1">
            <p className="text-xs text-red-600">{fieldErrors.comment || ''}</p>
            <span
              className={`text-[11px] shrink-0 ${
                commentLength > 0 && commentLength < COMMENT_MIN ? 'text-amber-600' : 'text-slate-400'
              }`}
            >
              {commentLength}/{COMMENT_MAX}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm rounded-xl transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Submitting…' : 'Submit Review'}
        </button>
      </form>
    );
  };

  return (
    <div className="border-t border-slate-100 pt-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          Rating &amp; Reviews
        </h3>
        <span className="text-xs text-slate-500 font-medium">
          {reviewCount} verified review{reviewCount === 1 ? '' : 's'}
        </span>
      </div>

      {loading && !data.summary ? (
        <div className="py-6 text-center text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
        </div>
      ) : loadError ? (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {loadError}
          </span>
          <button type="button" onClick={fetchReviews} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-4">
              <div className="text-3xl font-black text-slate-900">
                {reviewCount > 0 ? Number(summary.average_rating).toFixed(1) : 'New'}
              </div>
              <div className="space-y-1">
                <StarRow value={summary.average_rating} />
                <p className="text-xs text-slate-500">
                  {reviewCount > 0
                    ? `Based on ${reviewCount} completed rental${reviewCount === 1 ? '' : 's'}`
                    : 'No ratings yet. Be the first renter to review!'}
                </p>
              </div>
            </div>

            {reviewCount > 0 && (
              <div className="flex-1 space-y-1 sm:border-l sm:border-slate-200 sm:pl-6">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = summary.distribution?.[star] || 0;
                  const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="w-3 text-right font-semibold">{star}</span>
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-6 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {renderFormArea()}

          {/* Review list */}
          {data.reviews.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {data.reviews.map((rv) => (
                <li key={rv.id} className="py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-sm font-bold shrink-0">
                        {rv.reviewer_name ? rv.reviewer_name.charAt(0).toUpperCase() : 'R'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{rv.reviewer_name}</p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Rented {formatDate(rv.start_date)} – {formatDate(rv.end_date)}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">{formatDate(rv.created_at)}</span>
                  </div>
                  <StarRow value={rv.rating} size="w-3.5 h-3.5" />
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line break-words">{rv.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
