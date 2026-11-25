        /**
         * App Configuration Data
         */
        const APPS = {
            'worship': {
                name: "Worship Companion",
                android: "https://play.google.com/store/apps/details?id=com.reyzie.worshipcompanion",
                ios: "https://apps.apple.com/in/app/worship-companion/id6759990066",
                logo: "/app-redirection/worship_logo.png"
            },
            'hymns': {
                name: "CSI Hymns Book",
                android: "https://play.google.com/store/apps/details?id=com.reyzie.hymns",
                ios: "https://apps.apple.com/us/app/csi-hymns-book/id6759966582",
                logo: "/app-redirection/hymns_logo.png" // Fallback to worship_logo.png if not found
            }
        };

        function getAppConfig() {
            const params = new URLSearchParams(window.location.search);
            const appKey = document.documentElement.dataset.app || params.get('app')?.toLowerCase() || 'worship';
            return APPS[appKey] || APPS['worship'];
        }

        const config = getAppConfig();

        // ─── Debug Info ───
        console.log('App Config Loaded:', config.name);
        
        // Dynamically update UI
        document.getElementById('android-btn').href = config.android;
        document.getElementById('ios-btn').href = config.ios;
        document.querySelector('.app-icon img').src = config.logo;
        document.querySelectorAll('strong').forEach(el => el.textContent = config.name);
        
        // Handle logo fallback
        const logoImg = document.querySelector('.app-icon img');
        logoImg.onerror = function() {
            console.log('Logo failed to load, using default.');
            this.src = "/app-redirection/worship_logo.png";
        };

        function redirect() {
            const userAgent = (navigator.userAgent || navigator.vendor || window.opera).toLowerCase();
            const loadingState = document.getElementById('loading-state');
            const choiceState = document.getElementById('choice-state');

            console.log('Detecting platform:', userAgent);

            let targetUrl = null;

            // 1. Android Detection
            if (userAgent.indexOf("android") > -1) {
                targetUrl = config.android;
            } 
            // 2. iOS Detection
            else if (/ipad|iphone|ipod/.test(userAgent) && !window.MSStream) {
                targetUrl = config.ios;
            }

            if (targetUrl) {
                console.log('Redirecting to:', targetUrl);
                // Try immediate redirect
                window.location.replace(targetUrl);
                
                // Fallback: If still on page after 2s, show choice
                setTimeout(() => {
                    if (!document.hidden) {
                        loadingState.classList.add('hidden');
                        choiceState.classList.remove('hidden');
                    }
                }, 2500);
            } else {
                // Desktop or unknown
                console.log('Unknown platform, showing choice.');
                loadingState.classList.add('hidden');
                choiceState.classList.remove('hidden');
            }
        }

        // Execute on load
        window.addEventListener('load', redirect);
    
