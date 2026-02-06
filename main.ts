// YouTube Thumbnail Downloader API - Deno Deploy
// Deploy on: https://dash.deno.com

// YouTube thumbnail URL generator
function getYouTubeThumbnails(videoId: string) {
    return {
        maxresdefault: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        sddefault: `https://img.youtube.com/vi/${videoId}/sddefault.jpg`,
        hqdefault: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        mqdefault: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        default: `https://img.youtube.com/vi/${videoId}/default.jpg`,
        hq720: `https://img.youtube.com/vi/${videoId}/hq720.jpg`,
        maxres1: `https://img.youtube.com/vi/${videoId}/maxres1.jpg`,
        maxres2: `https://img.youtube.com/vi/${videoId}/maxres2.jpg`,
        maxres3: `https://img.youtube.com/vi/${videoId}/maxres3.jpg`
    };
}

// Extract video ID from YouTube URL
function extractVideoId(url: string): string | null {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
        /^([a-zA-Z0-9_-]{11})$/
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    return null;
}

// CORS headers
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

// Main handler
Deno.serve(async (req: Request) => {
    const url = new URL(req.url);
    const pathname = url.pathname;

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }

    // Root endpoint - API info
    if (pathname === '/' || pathname === '') {
        return new Response(JSON.stringify({
            message: 'YouTube Thumbnail API - Deno Deploy',
            endpoints: {
                'GET /api/thumbnail/:videoId': 'Get all thumbnail URLs',
                'POST /api/thumbnail': 'Get thumbnails from YouTube URL (JSON body with url field)',
                'GET /api/thumbnail/:videoId/:quality': 'Get specific quality thumbnail'
            },
            example: {
                'Video ID': '/api/thumbnail/dQw4w9WgXcQ',
                'With URL': 'POST /api/thumbnail with {"url": "https://youtube.com/watch?v=dQw4w9WgXcQ"}',
                'Specific quality': '/api/thumbnail/dQw4w9WgXcQ/maxresdefault'
            }
        }, null, 2), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }

    // POST /api/thumbnail - Get thumbnail from URL
    if (pathname === '/api/thumbnail' && req.method === 'POST') {
        try {
            const body = await req.json();
            const { url: videoUrl } = body;

            if (!videoUrl) {
                return new Response(JSON.stringify({
                    success: false,
                    message: 'YouTube URL required in body'
                }), {
                    status: 400,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            const videoId = extractVideoId(videoUrl);

            if (!videoId) {
                return new Response(JSON.stringify({
                    success: false,
                    message: 'Invalid YouTube URL'
                }), {
                    status: 400,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            const thumbnails = getYouTubeThumbnails(videoId);

            return new Response(JSON.stringify({
                success: true,
                videoId: videoId,
                thumbnails: thumbnails
            }, null, 2), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        } catch (error) {
            return new Response(JSON.stringify({
                success: false,
                message: 'Invalid JSON body'
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }
    }

    // GET /api/thumbnail/:videoId or /api/thumbnail/:videoId/:quality
    const apiMatch = pathname.match(/^\/api\/thumbnail\/([a-zA-Z0-9_-]+)(?:\/([a-z0-9]+))?$/);
    
    if (apiMatch) {
        const videoId = apiMatch[1];
        const quality = apiMatch[2];

        const thumbnails = getYouTubeThumbnails(videoId);

        // Specific quality requested
        if (quality) {
            if (!(quality in thumbnails)) {
                return new Response(JSON.stringify({
                    success: false,
                    message: `Invalid quality. Options: ${Object.keys(thumbnails).join(', ')}`
                }), {
                    status: 400,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            return new Response(JSON.stringify({
                success: true,
                videoId: videoId,
                quality: quality,
                url: thumbnails[quality as keyof typeof thumbnails]
            }, null, 2), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        }

        // All thumbnails
        return new Response(JSON.stringify({
            success: true,
            videoId: videoId,
            thumbnails: thumbnails
        }, null, 2), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }

    // 404 for unknown routes
    return new Response(JSON.stringify({
        success: false,
        message: 'Not Found'
    }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
});
