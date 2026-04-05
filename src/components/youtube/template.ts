export interface YouTubeEmbedOptions {
  thumbnailQuality?: "maxresdefault" | "sddefault" | "hqdefault";
  startTime?: number;
  showTitle?: boolean;
  customCaption?: string;
}

export function generateYouTubeEmbed(videoId: string, title: string, options?: YouTubeEmbedOptions): string {
  const quality = options?.thumbnailQuality || "sddefault";
  const startParam = options?.startTime ? `&start=${options.startTime}` : "";
  const showTitle = options?.showTitle !== false;
  const displayTitle = options?.customCaption || title;
  const titleHtml = showTitle ? `\n    <div class="video-title">${escapeHtml(displayTitle)}</div>` : "";

  return `<div class="video-container">
  <div id="youtube-player-${videoId}" class="youtube-player" data-id="${videoId}" data-start="${options?.startTime || 0}" data-quality="${quality}">
    <div class="thumbnail-container"></div>${titleHtml}
    <div class="play-button"></div>
  </div>
</div>

<script>
  (function() {
    var playerId = 'youtube-player-${videoId}';
    var player = document.getElementById(playerId);
    var thumbnailContainer = player.querySelector('.thumbnail-container');
    var quality = player.dataset.quality || 'sddefault';

    function loadThumbnail() {
      var source = 'https://img.youtube.com/vi/'+ player.dataset.id +'/' + quality + '.jpg';
      var image = new Image();
      image.src = source;
      image.addEventListener('load', function() {
        thumbnailContainer.style.backgroundImage = 'url(' + source + ')';
        thumbnailContainer.classList.add('loaded');
      });
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            loadThumbnail();
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '40px' });
      observer.observe(player);
    } else {
      loadThumbnail();
    }

    player.addEventListener('click', function(e) {
      if (e.target.classList.contains('youtube-player') || e.target.classList.contains('play-button') || e.target.classList.contains('thumbnail-container')) {
        var start = player.dataset.start || '0';
        var iframe = document.createElement('iframe');
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('src', 'https://www.youtube.com/embed/'+ this.dataset.id +'?rel=0&showinfo=0&autoplay=1${startParam}');
        this.innerHTML = '';
        this.appendChild(iframe);
      }
    });
  })();
</script>`;
}

export function generatePlaylistEmbed(playlistId: string, title: string): string {
  const displayTitle = title || "YouTube Playlist";
  return `<div class="video-container">
  <div class="youtube-player">
    <iframe
      width="100%"
      height="100%"
      src="https://www.youtube.com/embed/videoseries?list=${playlistId}&rel=0"
      frameborder="0"
      allowfullscreen
      style="aspect-ratio: 16/9; width: 100%; border: none;">
    </iframe>
    <div class="video-title">${escapeHtml(displayTitle)}</div>
  </div>
</div>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
