"use client";

import { useState, useEffect, useCallback, type ComponentType } from "react";
import { MarketLink } from "@/components/nav/MarketLink";
import { useParams, useRouter } from "next/navigation";
import Link from "@/components/nav/MarketLink";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useAuthGate } from "@/context/AuthGate";
import { formatPrice, formatRelativeTime } from "@/lib/utils";
import { PropertyCard } from "@/components/properties/PropertyCard";
import type { User, Property, PaginatedResponse } from "@/types";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import * as AppIcons from "@/lib/core/themes/app_icons";
import { toast } from "sonner";

const asIcon = (I: ComponentType<{ className?: string }>) => I;

interface PublicUser extends User {
  is_following?: boolean;
  // «يردّ عادةً خلال ساعة» — يحسبه الخادم من الشات ويُخفيه عند قلّة العيّنة.
  response_label?: string | null;
}
interface UserRatingItem {
  id: number;
  rater: number;
  rater_name: string;
  rater_avatar: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

export default function PublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user: me } = useAuth();
  const { requireAuth } = useAuthGate();
  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [ratings, setRatings] = useState<UserRatingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("spam");
  const [reportDetail, setReportDetail] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const toggleBlock = async () => {
    setBlockBusy(true);
    try {
      const { data } = await api.post("/social/block/", { user_id: Number(id) });
      setBlocked(!!data.blocked);
      toast.success(data.message ?? (data.blocked ? "تم حظر المستخدم" : "تم إلغاء الحظر"));
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBlockBusy(false); }
  };

  const submitReport = async () => {
    setReportBusy(true);
    try {
      await api.post("/social/report/", { user_id: Number(id), reason: reportReason, detail: reportDetail });
      toast.success("تم إرسال البلاغ");
      setReportOpen(false); setReportDetail("");
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setReportBusy(false); }
  };

  const isSelf = !!me && !!profile && me.id === profile.id;

  const startConversation = async () => {
    if (!requireAuth()) return;
    setStartingChat(true);
    try {
      const { data } = await api.post("/chat/conversations/", { recipient_id: Number(id) });
      router.push(`/chat/${data.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setStartingChat(false);
    }
  };

  const loadRatings = useCallback(() => {
    api.get(`/social/users/${id}/ratings/`)
      .then((r) => setRatings(r.data.results ?? r.data ?? []))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    api.get<PublicUser>(`/auth/users/${id}/`)
      .then((r) => { setProfile(r.data); setFollowing(!!r.data.is_following); })
      .catch(() => toast.error("لم يتم العثور على المستخدم"))
      .finally(() => setLoading(false));

    api.get<PaginatedResponse<Property>>("/properties/", { params: { user: id, offset: 0, limit: 20 } })
      .then((r) => setProperties(r.data.results))
      .catch(() => {});

    loadRatings();
  }, [id, loadRatings]);

  const toggleFollow = async () => {
    if (!requireAuth()) return;
    setFollowBusy(true);
    try {
      const { data } = await api.post(`/social/follow/${id}/`);
      setFollowing(!!data.is_following);
      setProfile((p) => p ? { ...p, followers_count: p.followers_count + (data.is_following ? 1 : -1) } : p);
      toast.success(data.message);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setFollowBusy(false); }
  };

  const submitRating = async () => {
    if (!requireAuth()) return;
    setSubmitting(true);
    try {
      await api.post(`/social/users/${id}/rate/`, { rating, comment });
      toast.success("تم إرسال تقييمك");
      setComment("");
      setRating(5);
      loadRatings();
      api.get<PublicUser>(`/auth/users/${id}/`).then((r) => setProfile(r.data)).catch(() => {});
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );

  if (!profile) return (
    <div className="text-center py-20">
      <p className="text-muted-500 text-h3">المستخدم غير موجود</p>
      <MarketLink href="/properties"><Button className="mt-4">العودة للعقارات</Button></MarketLink>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="bg-white rounded-2xl card-shadow p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center overflow-hidden flex-shrink-0">
            {profile.avatar ? (
              <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <AppIcons.user className="h-10 w-10 text-primary" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-h3 font-bold text-ink">{profile.full_name}</h1>
              {profile.is_verified && (
                <span className="flex items-center gap-0.5 text-caption text-success-600 font-medium">
                  <AppIcons.checkCircle className="h-4 w-4" /> موثّق
                </span>
              )}
            </div>
            {profile.city_name && (
              <p className="flex items-center gap-1 text-body text-muted-500 mt-1">
                <AppIcons.mapPoint className="h-3.5 w-3.5" /> {profile.city_name}
              </p>
            )}
            {profile.response_label && (
              <p className="flex items-center gap-1 text-body text-primary font-medium mt-1">
                <AppIcons.chatRoundDots className="h-3.5 w-3.5" /> {profile.response_label}
              </p>
            )}
            {profile.bio && <p className="text-body text-muted-600 mt-2 leading-relaxed">{profile.bio}</p>}
          </div>
          {!isSelf && (
            <div className="flex flex-col gap-2 shrink-0">
              {me && (
                <Button onClick={toggleFollow} loading={followBusy} variant={following ? "outline" : "primary"} size="sm">
                  {following ? <><AppIcons.userMinus className="h-4 w-4" /> إلغاء المتابعة</> : <><AppIcons.userPlus className="h-4 w-4" /> متابعة</>}
                </Button>
              )}
              <Button onClick={startConversation} loading={startingChat} variant="outline" size="sm">
                <AppIcons.chatRoundDots className="h-4 w-4" /> مراسلة
              </Button>
              {me && (
                <>
                  <Button onClick={toggleBlock} loading={blockBusy} variant="outline" size="sm">
                    {blocked ? "إلغاء الحظر" : "حظر"}
                  </Button>
                  <Button onClick={() => setReportOpen(true)} variant="ghost" size="sm">
                    بلاغ
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-muted-100">
          <div className="text-center">
            <p className="text-h3 font-bold text-ink">{profile.properties_count}</p>
            <p className="text-caption text-muted-500">عقار</p>
          </div>
          <div className="text-center">
            <p className="text-h3 font-bold text-ink">{profile.average_rating ?? "—"}</p>
            <p className="text-caption text-muted-500">متوسط التقييم</p>
          </div>
          <div className="text-center">
            <p className="text-h3 font-bold text-ink">{profile.followers_count}</p>
            <p className="text-caption text-muted-500">متابع</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Properties */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-2xl card-shadow p-6">
            <h2 className="font-bold text-ink mb-4 flex items-center gap-1.5">
              <AppIcons.buildings2 className="h-5 w-5 text-primary" /> عقارات {profile.full_name}
            </h2>
            {properties.length === 0 ? (
              <EmptyState icon={asIcon(AppIcons.buildings2)} title="لا توجد عقارات" />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {properties.map((l) => (
                  <PropertyCard key={l.id} property={l} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Ratings */}
        <div className="space-y-5">
          {/* Rate form */}
          {!isSelf && (
            <div className="bg-white rounded-2xl card-shadow p-5">
              <h3 className="font-bold text-ink mb-3">قيّم هذا المستخدم</h3>
              {me ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <StarRating rating={rating} interactive onChange={setRating} />
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                    placeholder="تعليق (اختياري)"
                    className="w-full border border-muted-200 rounded-xl px-4 py-2.5 text-body focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                  />
                  <Button size="sm" onClick={submitRating} loading={submitting} fullWidth className="mt-3">
                    <AppIcons.star className="h-4 w-4" /> إرسال التقييم
                  </Button>
                </>
              ) : (
                <div className="text-center">
                  <p className="text-body text-muted-500 mb-3">سجّل الدخول لتقييم المستخدم</p>
                  <Button size="sm" variant="outline" fullWidth onClick={() => requireAuth()}>تسجيل الدخول</Button>
                </div>
              )}
            </div>
          )}

          {/* Ratings list */}
          <div className="bg-white rounded-2xl card-shadow p-5">
            <h3 className="font-bold text-ink mb-4">التقييمات ({ratings.length})</h3>
            {ratings.length === 0 ? (
              <p className="text-body text-muted text-center py-4">لا توجد تقييمات بعد</p>
            ) : (
              <div className="space-y-4">
                {ratings.map((r) => (
                  <div key={r.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {r.rater_avatar ? <img src={r.rater_avatar} className="w-full h-full object-cover" alt="" /> : <AppIcons.user className="h-4 w-4 text-primary" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-semibold text-body text-ink">{r.rater_name}</span>
                        <StarRating rating={r.rating} size="sm" />
                      </div>
                      {r.comment && <p className="text-body text-muted-600">{r.comment}</p>}
                      <p className="text-caption text-muted mt-0.5">{formatRelativeTime(r.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-ink">الإبلاغ عن المستخدم</h3>
            <div>
              <label className="block text-body font-medium text-muted-700 mb-1.5">السبب</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full h-11 border border-muted-200 rounded-xl px-3 text-body bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="spam">إزعاج/سبام</option>
                <option value="harassment">تحرّش/إساءة</option>
                <option value="scam">احتيال</option>
                <option value="inappropriate">محتوى غير لائق</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <div>
              <label className="block text-body font-medium text-muted-700 mb-1.5">تفاصيل (اختياري)</label>
              <textarea
                value={reportDetail}
                onChange={(e) => setReportDetail(e.target.value)}
                rows={3}
                placeholder="اكتب تفاصيل إضافية..."
                className="w-full border border-muted-200 rounded-xl px-4 py-2.5 text-body focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={submitReport} loading={reportBusy} fullWidth>إرسال البلاغ</Button>
              <Button onClick={() => setReportOpen(false)} variant="outline">إلغاء</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
