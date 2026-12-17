function RouteDiagram (options, makeRender = true)
{
    let m_oConfig = {};
    let m_oVar = {};
    let isFirefox = typeof InstallTrigger !== 'undefined';
    
    const DEFAULT = {
        stopRadius: 3,
        rectRadiusX: 12,
        rectRadiusY: 12,
        rectMargin: 10,
        rectWidth: 35,
        listItemHeight: 40,
        listItemWidth: 220,
        listItemMinWidth: 220,
        allowMaxWidthOfList: false,
        direction: 1,
        svgDirection: 'ltr',
        centerAxisColor: 'grey',
        vehicleIconScale: 0.75,
        vehicleAnimateDuration: 500,
        colorScheme: [
            '#fe0000', 
            '#0000fe', 
            '#0aff05', 
            '#f6be00', 
            '#663919', 
            '#69488e', 
            '#435a15', 
            '#1abdc5', 
            '#dc58ea', 
            '#6cce61', 
            '#d78b69', 
            '#c5c9b4', 
            '#fa217f', 
            '#788ce0'
        ],
        vehicleTimesToLeftPanel: false, //cas na zastavke po kliknuti na vozidlo do osobitneho laveho panelu
        showStopIcon: true,
        platformToSup: false,
        vehicleIconsPath: {
            bus: null,
            tram: null,
            trolley: null
        },
        stopFill: null,
        showVehicle: null
    };
    
    const VEHICLETYPES = {
        63: 'bus',
        1034: 'tram',
        1742: 'trolley'
    };
    
    const EVENTS = {
        route: {
            click: null,
            mouseover: null,
            mouseout: null
        },
        vehicle: {
            click: null,
            mouseover: null,
            mouseout: null
        }
    };
    
    function isDefined (value)
    {
        if(value === null)
        {
            return false;
        }
        
        if(value === undefined)
        {
            return false;
        }
        
        return true;
    }
    
    function randomColor ()
    {
        return '#' + Math.floor(Math.random()*16777215).toString(16);
    }
    
    function createContent ()
    {
        if(isDefined(m_oConfig.content))
        {
            m_oConfig.content.html('');
            //m_oConfig.content.attr('class', 'RouteDiagram__wrapper');
            
            m_oVar.wrapperContent = m_oConfig.content.append('div')
                .attr('class', 'RouteDiagram__wrapper');
            
            if(m_oConfig.svgDirection === 'rtl')
            {
                m_oVar.wrapperContent.style('flex-flow', 'row');
            }
            else
            {
                m_oVar.wrapperContent.style('flex-flow', 'row-reverse');
            }
            
            if(m_oConfig.vehicleTimesToLeftPanel)
            {
                m_oVar.timeContent = m_oVar.wrapperContent.append('div').attr('id', 'RouteDiagram-times');
            }
            
            m_oVar.diagramContent = m_oVar.wrapperContent.append('div').attr('id', 'RouteDiagram-content');
            m_oVar.listContent = m_oVar.wrapperContent.append('div').attr('id', 'RouteDiagram-list');      
            
            if(m_oConfig.allowMaxWidthOfList)
            {
                m_oVar.listContent.style('flex', 1);
                m_oVar.diagramContent.style('flex', 'none');
            }
            else
            {
                m_oVar.listContent.style('flex', 'none');
                m_oVar.diagramContent.style('flex', 1);
            }
            
        }
        else
        {
            console.log('Nezadefinoval si content');
            return false;
        }
        
        return true;
    }
    
    function setDataByDirection ()
    {
        m_oVar.data = {};
        
        if(m_oConfig.direction)
        {
            if(m_oConfig.data.structure.forward.length > 0)
            {
                m_oVar.data.structure = m_oConfig.data.structure.forward;
                m_oVar.data.structureLength = m_oConfig.data.structure.forward.length;
            }
            else
            {
                console.log('Neexistuju data pre dopredny smer v strukture');
                return false;
            }
            
            if(m_oConfig.data.routes.length > 0)
            {
                m_oVar.data.routes = m_oConfig.data.routes.filter(route => route.direction === m_oConfig.direction);
                m_oVar.data.routesLength = m_oVar.data.routes.length;
            }
            else
            {
                console.log('Neexistuju data pre trasy');
                return false;
            } 

        }
        else
        {
            if(m_oConfig.data.structure.backward.length > 0)
            {
                m_oVar.data.structure = m_oConfig.data.structure.backward;
                m_oVar.data.structureLength = m_oConfig.data.structure.backward.length;
            }
            else
            {
                console.log('Neexistuju data pre spatny smer v strukture');
                return false;
            }
            
            if(m_oConfig.data.routes.length > 0)
            {
                m_oVar.data.routes = m_oConfig.data.routes.filter(route => route.direction === m_oConfig.direction);
                m_oVar.data.routesLength = m_oVar.data.routes.length;
            }
            else
            {
                console.log('Neexistuju data pre trasy v spatnom smere');
                return false;
            } 
        }
        
         return true;
    }
    
    function createList ()
    {

        if(isDefined(m_oVar.listContent))
        {
            
            m_oVar.listContent.html('');
            
            m_oVar.list = m_oVar.listContent.selectAll('div')
                .data(m_oVar.data.structure);
        
            if(m_oConfig.vehicleTimesToLeftPanel)
            {
                m_oVar.timeContent.html('');
                m_oVar.time = m_oVar.timeContent.selectAll('div')
                    .data(m_oVar.data.structure);
            }

            m_oVar.listItems = m_oVar.list.enter().append('div')
                .style('height', m_oConfig.listItemHeight + 'px')
                .style('color', d => {
                    if(m_oConfig.highlightPlatform && m_oConfig.highlightPlatform === d.platformId) {
                        return 'var(--main-color)';
                    }

                    return '';
                } )
                //.style('width', m_oConfig.listItemWidth + 'px')
                .attr('data-platfromuniqueid', d => d.platformUniqueId);
        
            if(m_oConfig.vehicleTimesToLeftPanel)
            {
                m_oVar.timeItems = m_oVar.time.enter().append('div')
                    .style('height', m_oConfig.listItemHeight + 'px')
                    .attr('data-platformuniqueid', d => d.platformUniqueId)
                    .attr('class', 'RouteDiagram-times__item');
            
                createTimeItemsMap();
            }
       
            switch(m_oConfig.svgDirection)
            {
                case 'rtl' :
                    m_oVar.listItems.attr('class', 'RouteDiagram-list__item RouteDiagram-list__item--rtl');
                    
                default :
                    m_oVar.listItems.attr('class', 'RouteDiagram-list__item RouteDiagram-list__item--ltr');
                    //m_oVar.timeItems.attr('class', 'RouteDiagram-list__item RouteDiagram-list__item--ltr');
            }
            
            
            if(m_oConfig.showStopIcon)
            {
                m_oVar.listItems.append('span')
                    .attr('class', 'RouteDiagram-list__item--icon');
            }

            if(m_oConfig.platformToSup)
            {
                    let text = m_oVar.listItems.append('span')
                        .text(d => d.platformName)
                        .attr('class', 'RouteDiagram-list__item--text');
                    text.append('sup')
                        .text(d => d.platformNumber);
            }
            else
            {
                m_oVar.listItems.append('span')
                    .text(d => '[' + d.platformNumber + '] ')
                    .attr('class', 'RouteDiagram--text-bolder RouteDiagram__list__item--platform');
            
                m_oVar.listItems.append('span')
                    .text(d => d.platformName)
                    .attr('class', 'RouteDiagram-list__item--text');
            }

            
            if(m_oConfig.allowMaxWidthOfList)
            {
                m_oVar.listItems.style('width', '100%');
                m_oVar.listItems.style('min-width', m_oConfig.listItemMinWidth + 'px');
            }
            else
            {
                m_oVar.listItems.style('width', m_oConfig.listItemWidth + 'px');
            }
        
            createListItemMap();
      
            return true;
        }
        
        return false;
    }
    
    function createListItemMap ()
    {
        if(isDefined(m_oVar.listItems))
        {
            m_oVar.listItemsMap = new Map();
            
            m_oVar.listItems.each(function (d) {
                m_oVar.listItemsMap.set(d.platformUniqueId, d3.select(this));
            });
        }
    }
    
    function createTimeItemsMap ()
    {
        m_oVar.timeItemsMap = new Map();
        
        m_oVar.timeItems.each(function (d) {
            m_oVar.timeItemsMap.set(d.platformUniqueId, d3.select(this));
        });
    }
    
    function calculateRatioAndOfssetY ()
    {
        let oNode = m_oVar.wrapperContent.node();
        let iBounding = oNode.getBoundingClientRect();

        m_oVar.listItemsHeight = iBounding.height;
        m_oVar.ratioY = iBounding.height / m_oVar.data.structureLength;
        m_oVar.offsetY = (m_oConfig.listItemHeight / 2) + (m_oConfig.stopRadius / 2);
        m_oVar.lineGenerator = d3.line()
            .x(d => d.x)
            .y(d => d.y + m_oVar.offsetY);
    }
    
    function createSvgContent ()
    {
        m_oVar.svg = {};
        
        if(isDefined(m_oVar.diagramContent))
        {
            m_oVar.svg.content = m_oVar.diagramContent.append('svg');
        
            if(m_oConfig.svgDirection === 'rtl')
            {
                m_oVar.svg.content.attr('transform', 'scale(-1, 1)');
            }
            else
            {
                m_oVar.svg.content.attr('transform', '');
            }

            m_oVar.svg.g = m_oVar.svg.content.append('g')
                    .attr('class', 'RouteDiagram-routes');
            
            m_oVar.svg.gVehicles = m_oVar.svg.content.append('g')
                    .attr('class', 'RouteDiagram__vehicles');
            
            createDefs();
            
            return true;
        }
        
        return false;
    }
    
    function createDefs ()
    {
        if(isDefined(m_oVar.svg.content))
        {
            m_oVar.defs = {};
            m_oVar.defs.content = m_oVar.svg.content.append('defs');

            m_oVar.defs.startIcon = m_oVar.defs.content.append('g')
                .attr('id', 'RouteDiagram-defs-icon-start');

            m_oVar.defs.endIcon = m_oVar.defs.content.append('g')
                .attr('id', 'RouteDiagram-defs-icon-end'); 

            m_oVar.defs.startIcon.append('circle')
                .attr('cx', 6.78)
                .attr('cy', 6.78)
                .attr('r', 6.28)
                .attr('class', 'RouteDiagram__defs--icon-circle');

            m_oVar.defs.startIcon.append('polygon')
                .attr('points', '6.68 11.65 11.21 4.2 2.15 4.2 6.68 11.65');

            m_oVar.defs.endIcon.append('circle')
                .attr('cx', 6.78)
                .attr('cy', 6.78)
                .attr('r', 6.28)
                .attr('class', 'RouteDiagram__defs--icon-circle');
        
            m_oVar.defs.endIcon.append('polygon')
                .attr('points', '6.68 8.91 9.47 4.32 3.89 4.32 6.68 8.91');

            m_oVar.defs.endIcon.append('rect')
                .attr('x', 2.22)
                .attr('y', 7.67)
                .attr('width', 8.94)
                .attr('height', 1.39)
                .attr('transform', 'translate(13.39 16.72) rotate(180)');
        
            m_oVar.defs.endIcon.append('rect')
                .attr('x', 4.3)
                .attr('y', 3.81)
                .attr('width', 4.79)
                .attr('height', 1.39)
                .attr('transform', 'translate(11.2 -2.19) rotate(90)');
          
            createVehicleDefs();
                
            return true;
        }
        
        return false;
                
    }
    
    function createVehicleDefs ()
    {
        //default svg vozidlo
        m_oVar.defs.busIcon = m_oVar.defs.content.append('g')
            .attr('id', 'RouteDiagram-defs-vehicle-default');
    
        m_oVar.defs.busIcon.append('circle')
            .attr('cx', 11.83)
            .attr('cy', 11.83)
            .attr('r', 11.83)
            .attr('class', 'RouteDiagram__defs--fill-green');

        m_oVar.defs.busIcon.append('path')
            .attr('d', 'M7.77,19a.45.45,0,0,1-.4.49H6.1A.45.45,0,0,1,5.7,19V16.83a.44.44,0,0,1,.4-.48H7.37a.44.44,0,0,1,.4.48Z')
            .attr('class', 'RouteDiagram__defs--fill-white');

        m_oVar.defs.busIcon.append('path')
            .attr('d', 'M17.89,19a.45.45,0,0,1-.4.49H16.22a.45.45,0,0,1-.4-.49V16.83a.44.44,0,0,1,.4-.48h1.27a.44.44,0,0,1,.4.48Z')
            .attr('class', 'RouteDiagram__defs--fill-white');

        m_oVar.defs.busIcon.append('path')
            .attr('d', 'M18.2,15.91V14.12h0a2,2,0,0,0,0-.34V6.16c0-1.65-1.47-1.15-3.32-1.65,0,0-2.42-.34-3.24-.33s-2.83.33-2.83.33c-1.73.43-3.34,0-3.34,1.65v7.62a3.11,3.11,0,0,0,0,.34h0v1.79a1,1,0,0,0-.31.71,1,1,0,0,0,1,.95H17.55a1,1,0,0,0,.65-1.66ZM6.16,6.3H17.51v5.91a49.14,49.14,0,0,1-5.86.84,52.16,52.16,0,0,1-5.49-.84Zm6.67,8.28v1h-.15v-1Zm-.31,0v1h-.15v-1Zm-.3,0v1h-.16v-1Zm-.31,0v1h-.15v-1Zm-.31,0v1h-.15v-1Zm-.3,0v1h-.16v-1Zm-.31,0v1h-.15v-1ZM7.92,15.66H6.24a.58.58,0,0,1-.58-.58.57.57,0,0,1,.58-.57H7.92a.57.57,0,0,1,.58.57A.58.58,0,0,1,7.92,15.66Zm1.23-.08H9v-1h.15Zm.31,0H9.3v-1h.16Zm.3,0H9.61v-1h.15Zm.31,0H9.92v-1h.15Zm.31,0h-.16v-1h.16Zm.3,0h-.15v-1h.15Zm2.23,1.61H10.76v-1h2.15Zm.23-1.61H13v-1h.16Zm.3,0h-.15v-1h.15Zm.31,0H13.6v-1h.15Zm.31,0H13.9v-1h.16Zm.3,0h-.15v-1h.15Zm.31,0h-.15v-1h.15Zm2.61.08H15.59a.57.57,0,0,1-.57-.58.56.56,0,0,1,.57-.57h1.69a.57.57,0,0,1,.57.57A.58.58,0,0,1,17.28,15.66Z')
            .attr('class', 'RouteDiagram__defs--fill-white');

        m_oVar.defs.busIcon.append('rect')
            .attr('x', 7.54)
            .attr('y', 17.57)
            .attr('width', 8.43)
            .attr('height', 0.84)
            .attr('class', 'RouteDiagram__defs--fill-white');

        m_oVar.defs.busIcon.append('path')
            .attr('d', 'M5.55,12.76c0,.16-.22.29-.49.29H4.57c-.26,0-.48-.13-.48-.29V11.45c0-.16.22-.32.48-.32h.49c.27,0,.49.16.49.32Z')
            .attr('class', 'RouteDiagram__defs--fill-white');

        m_oVar.defs.busIcon.append('path')
            .attr('d', 'M19.58,12.76c0,.16-.22.29-.49.29h-.48c-.27,0-.49-.13-.49-.29V11.45c0-.16.22-.32.49-.32h.48c.27,0,.49.16.49.32Z')
            .attr('class', 'RouteDiagram__defs--fill-white');
    
    
        if(isDefined(m_oConfig.vehicleIconsPath))
        {
            for(let key in m_oConfig.vehicleIconsPath)
            {
                if(isDefined(m_oConfig.vehicleIconsPath[key]))
                {
                    m_oVar.defs[key + 'Icon'] = m_oVar.defs.content.append('svg:image')
                        .attr('xlink:href', d =>  m_oConfig.vehicleIconsPath[key])
                        .attr('id', 'RouteDiagram-defs-vehicle-' + key);
                }
            }
            
        }
    }
    
    function compareRouteAndStructurePlatforms (oConfig, iPlatformId, iSegmentOrder, sColor, iRouteId)
    {
        for(let j = oConfig.iIndex; j < m_oVar.data.structureLength; j++)
        {
            let iStructurePlatformId = m_oVar.data.structure[j].platformId;
            let iCoorY = j * m_oVar.ratioY;
   
            if(iPlatformId === iStructurePlatformId)
            {
                
                let oPlatform = {
                    platformId: iStructurePlatformId,
                    x: oConfig.iCoorX,
                    y: iCoorY,
                    segmentId: oConfig.iSegmentId + 1,
                    first: false,
                    last: false,
                    lastInSegment: false,
                    firstInSegment: false,
                    color: sColor,
                    segmentOrder: iSegmentOrder,
                    platformUniqueId: m_oVar.data.structure[j].platformUniqueId
                };
                
                oConfig.aPlatforms.push(oPlatform);
                oConfig.aRouteAllPlatforms.push(oPlatform);

                if(oConfig.bFirst)
                {
                    oConfig.aPlatforms[0].first = oConfig.bFirst;
                    oConfig.bFirst = false;
                }

                if(oConfig.bFirstInSegment)
                {
                    
                    oConfig.aPlatforms[0].firstInSegment = oConfig.bFirstInSegment;
                    oConfig.bFirstInSegment = false;
                    
                    if(oConfig.iIndex > 0)
                    {
                        oConfig.aPlatforms.splice(0, 0, {
                            x: oConfig.iCoorX,
                            y: iCoorY - (m_oConfig.listItemHeight / 2),
                            platformId: 0
                        });
                        
                    }
                }

                oConfig.iIndex = j + 1;
                break;
            }
            else if(oConfig.aPlatforms.length > 0)
            {
                let iPlatformsLen = oConfig.aPlatforms.length - 1;
                oConfig.aPlatforms[iPlatformsLen].lastInSegment = true;
                
                oConfig.aPlatforms.push({
                    x: oConfig.iCoorX,
                    y: oConfig.aPlatforms[iPlatformsLen].y + (m_oConfig.listItemHeight / 2),
                    platformId: 0
                });

                oConfig.aSegments.push(
                {
                    platforms: oConfig.aPlatforms,
                    routeId: iRouteId,
                    segmentId: ++oConfig.iSegmentId,
                    color: sColor
                });

                oConfig.aPlatforms = [];
                oConfig.bFirstInSegment = true;
            }
        }
    }

    function prepareData ()
    {
        
        let oConfig = {
            bFirst: true,
            bFirstInSegment: true,
            aPlatforms: [],
            aRoutes: [],
            aSegments: [],
            iIndex: 0,
            iSegmentId: 0,
            iCoorX: 0,
            aRouteAllPlatforms: [],
            platformsSet: new Set()
        };
        
        for(let k = 0, routesLength =  m_oVar.data.routesLength; k < routesLength; k++)
        {
            let oRoute = m_oVar.data.routes[k];
            let iRouteId = oRoute.routeId;
            let sRouteNumber = oRoute.routeNumber;
            let sColor = null;
            
            if(isDefined(m_oConfig.visibleRoutes) && !m_oConfig.visibleRoutes.has(oRoute.routeId))
            {
                continue;
            }
            
            oConfig.iCoorX += (m_oConfig.rectWidth + m_oConfig.rectMargin);

            if(oRoute.color !== undefined)
            {
                sColor = oRoute.color;
            }
            else
            {
                sColor = isDefined(m_oConfig.colorScheme[k]) ? m_oConfig.colorScheme[k] : randomColor();
                oRoute.color = sColor;
            }

            for(let i = 0, len = oRoute.platforms.length; i < len; i++)
            {
                let iPlatformId = oRoute.platforms[i].platformId;
                let iSegmentOrder = oRoute.platforms[i].segmentOrder;

                compareRouteAndStructurePlatforms(oConfig, iPlatformId, iSegmentOrder, sColor, iRouteId);
            }

            if(oConfig.aPlatforms.length > 0)
            {
                let iPlatformsLen = oConfig.aPlatforms.length - 1;
                oConfig.aPlatforms[iPlatformsLen].lastInSegment = true;
                oConfig.aSegments.push(
                {
                    platforms: oConfig.aPlatforms,
                    routeId: iRouteId, 
                    segmentId: ++oConfig.iSegmentId,
                    color: sColor
                });
            }

            if(oConfig.aSegments.length > 0)
            {
                let iSegmentsLength = oConfig.aSegments.length - 1;
                let iPlatformsLength = oConfig.aSegments[iSegmentsLength].platforms.length - 1;

                oConfig.aSegments[iSegmentsLength].platforms[iPlatformsLength].last = true;
                oConfig.aRoutes.push(
                {
                    color: sColor,
                    routeNumber: sRouteNumber,
                    segments: oConfig.aSegments,
                    routeId: iRouteId,
                    rect: {
                        x: oConfig.aSegments[0].platforms[0].x,
                        y: oConfig.aSegments[0].platforms[0].y,
                        height: oConfig.aSegments[iSegmentsLength].platforms[iPlatformsLength].y
                    },
                    allPlatforms: oConfig.aRouteAllPlatforms
                });
            }

            oConfig.aSegments = [];
            oConfig.aPlatforms = [];
            oConfig.iIndex = 0;
            oConfig.iSegmentId = 0;
            oConfig.bFirst = true;
            oConfig.bFirstInSegment = true;
            oConfig.aRouteAllPlatforms = [];

        }
        
        m_oVar.data.routesPrepared = oConfig.aRoutes;
    }
    
    function createRoutesInDiagram ()
    {
        if(isDefined(m_oVar.svg.g))
        {
            m_oVar.svg.routes = m_oVar
                .svg
                .g
                .selectAll('routes') //appendne do skupiny g skupiny g podla poctu tras
                .data(m_oVar.data.routesPrepared)
                .enter()
                .append('g')
                .attr('data-routeId', d => d.routeId)
                .attr('class', 'RouteDiagram__route')
                .attr('id', d => 'RouteDiagram-route-' + d.routeId);
        
            return true;
        }
        
        return false;
    }
    
    function createCenterAxis ()
    {
        if(isDefined(m_oVar.svg.routes))
        {
            m_oVar.svg.centerAxis = m_oVar.svg.routes
                .append('path')
                .attr('class', 'RouteDiagram__centerAxis')
                .attr('stroke', m_oConfig.centerAxisColor)
                .attr('stroke-dasharray', '10,10')
                .attr('d', d => m_oVar.lineGenerator(d.allPlatforms));
            
            return true;
        }
        
        return false;
    }
    
    function createSegmentsInRoutes()
    {
        if(isDefined(m_oVar.svg.routes))
        {
            m_oVar.svg.segments = m_oVar.svg.routes.selectAll('segments') //appendne do skupiny tras skupiny segmentov podla poctu segmentov v jednotlivej trase
                .data(d => d.segments)
                .enter()
                .append('g')
                .attr('data-routeid', d => d.routeId)
                .attr('data-segmeniId', d => d.segmentId)
                .attr('class', 'RouteDiagram__segment');
        
            return true;
        }
        
        return false;
    };
    
    function createPaths ()
    {
        if(isDefined(m_oVar.svg.segments))
        {
            m_oVar.svg.paths = m_oVar.svg.segments
                .append('path')
                .style('stroke', d => d.color)
                .attr('class', 'RouteDiagram__path')
                .attr('d', d => m_oVar.lineGenerator(d.platforms));
                
            return true;
        }
        
        return false;
    }
    
    
    function createStopsInSegments ()
    {
        if(isDefined(m_oVar.svg.segments))
        {
            m_oVar.svg.stops = m_oVar.svg.segments.selectAll().data(d => d.platforms).enter().each(function(d,i) { 
                let oSelect = d3.select(this);
                let dStartIconWidth = m_oVar.defs.startIcon.node().getBoundingClientRect().width || 12.56;
                let dStartIconHeight = m_oVar.defs.startIcon.node().getBoundingClientRect().height || 12.56;
                let dCorrectStartIcon = dStartIconWidth / 2;
                
                let dEndIconWidth = m_oVar.defs.endIcon.node().getBoundingClientRect().width || 12.56;
                let dEndIconHeight = m_oVar.defs.endIcon.node().getBoundingClientRect().height || 12.56;
                let dCorrectEndIcon = dEndIconWidth / 2;
                
                if(d.platformId > 0)
                {

                    if(d.first)
                    {
                        let oUse = oSelect.append("use")
                            .attr("xlink:href","#RouteDiagram-defs-icon-start")
                            .attr('transform', 'translate(' + (d.x - dCorrectStartIcon) + ',' + (d.y + m_oVar.offsetY - (dStartIconHeight / 2)) + ')')
                            .style('fill', d.color)
                            .style('stroke', d.color)
                            .attr('class', 'RouteDiagram__stop--first-route');
                    }
                    else if(d.last)
                    {
                        let oUse = oSelect.append('use')
                            .attr('xlink:href', '#RouteDiagram-defs-icon-end')
                            .attr('transform', 'translate(' + (d.x - (dCorrectEndIcon)) + ',' + (d.y + m_oVar.offsetY - (dEndIconHeight / 2)) + ')')
                            .style('fill', d.color)
                            .style('stroke', d.color)
                            .attr('class', 'RouteDiagram__stop--last-route');
                    }
                    else if(d.lastInSegment || d.firstInSegment)
                    {
                        oSelect.append('circle')
                            .attr('cx', d.x)
                            .attr('cy', d.y + m_oVar.offsetY)
                            .attr('r', m_oConfig.stopRadius)
                            .attr('class', 'RouteDiagram__stop RouteDiagram__stop--first-segment');
                    }
                    else
                    {
                        const circle = oSelect.append('circle')
                            .attr('cx', d.x)
                            .attr('cy', d.y + m_oVar.offsetY)
                            .attr('r', m_oConfig.stopRadius)
                            .attr('class', 'RouteDiagram__stop');

                        if (isDefined(m_oConfig.stopFill))
                        {//If
                            circle.attr('fill', m_oConfig.stopFill);
                            circle.attr('stroke', d.color);
                        }
                        else
                        {
                             circle.attr('fill', d.color);
                            circle.attr('stroke', "white");
                        }
                    }
                }
            });
            
            return true;
        }
        
        return false;
    }
    
    function createCoverOfRoutes ()
    {
        if(isDefined(m_oVar.svg.routes))
        {
            m_oVar.svg.cover = m_oVar.svg.routes
                .append('rect')
                .attr('x', d => d.rect.x - (m_oConfig.rectWidth / 2))
                .attr('y', d => d.rect.y)
                .attr('width', m_oConfig.rectWidth)
                .attr('height', d => d.rect.height - d.rect.y + m_oVar.ratioY)
                .attr('rx', m_oConfig.rectWidth - 12)
                .attr('ry', m_oConfig.rectWidth - 12)
                .attr('class', 'RouteDiagram__cover')
                .on('mouseover', coverMouseOver)
                .on('mouseout', coverMouseOut)
                .on('click', coverClick);
            
            return true;
        }
        
        return false;
    }
    
    function coverMouseOver (event)
    {

        let oTarget = d3.select(event.target);
        oTarget.attr('class', 'RouteDiagram__cover RouteDiagram__cover--active');

        let aData = oTarget.data()[0];
        let aAllPlatforms = aData.allPlatforms;
        
        for(let i = 0, len = aAllPlatforms.length; i < len; i++)
        {
            let oPlatform = aAllPlatforms[i];
            let oListItem = m_oVar.listItemsMap.get(oPlatform.platformUniqueId);
            
            oListItem.classed('RouteDiagram-list__item--active', true);   
            
            if(m_oConfig.vehicleTimesToLeftPanel)
            {
                let oTimeItem = m_oVar.timeItemsMap.get(oPlatform.platformUniqueId);
                oTimeItem.classed('RouteDiagram-times__item--active', true);
            }
        }

        if(isDefined(EVENTS.route.mouseover))
        {
            EVENTS.route.mouseover.call(this, aData, event);
        }
    }
    
    function coverMouseOut (event)
    {

        let oTarget = d3.select(event.target);
        let aData = oTarget.data()[0];       
        oTarget.attr('class', null);
        oTarget.attr('class', 'RouteDiagram__cover');

        m_oVar.listItems.classed('RouteDiagram-list__item--active', false);
        
        if(m_oConfig.vehicleTimesToLeftPanel)
        {
            m_oVar.timeItems.classed('RouteDiagram-times__item--active', false);
        }
        
        if(isDefined(EVENTS.route.mouseout))
        {
            EVENTS.route.mouseout.call(this, aData, event);
        }
    }
    
    function coverClick (event)
    {
 
        let oTarget = d3.select(event.target);
        let aData = oTarget.data()[0];    
        
        if(isDefined(EVENTS.route.click))
        {
            EVENTS.route.click.call(this, aData, event);
        }
    }
    
    function vehicleClick (event)
    {
        
        let oTarget = d3.select(event.target);
        let aData = oTarget.data()[0];
        m_oVar.data.showVehicle = aData.vehicleId;
        
        removeTimes();

        /* Oznacenie vozidla */
        m_oVar.svg.vehicles.classed('RouteDiagram__vehicle--selected', false);
        d3.select('#RouteDiagram-vehicle-' + m_oVar.data.showVehicle).classed('RouteDiagram__vehicle--selected', true);
        
        /* Oznacenie/odznacenie nasledujucej a predchadzajucej zastavky kliknuteho vozidla */
        m_oVar.listItems.classed('RouteDiagram-list__item--next-vehicle', false);
        m_oVar.listItems.classed('RouteDiagram-list__item--previous-vehicle', false);
        m_oVar.listItemsMap.get(aData.nextPlatform.platformUniqueId).classed('RouteDiagram-list__item--next-vehicle', true);
        m_oVar.listItemsMap.get(aData.prevPlatform.platformUniqueId).classed('RouteDiagram-list__item--previous-vehicle', true);
        
        showTimes(aData);
        
        if(isDefined(EVENTS.vehicle.click))
        {
            EVENTS.vehicle.click.call(this, aData, event);
        }
    }
    
    function showTimes (data)
    {
        
        if(isDefined(data))
        {
            if(isDefined(data.times))
            {
                let keys = Object.keys(data.times);
                
                if(m_oConfig.vehicleTimesToLeftPanel)
                {
                    showTimesToLeftPanel(keys, data);
                }
                else
                {
                    showTimesToListItemPanel(keys, data);
                }
            }
        }
    }
    
    function showTimesToListItemPanel (keys, data)
    {
        for(let i = keys[0], len = data.route.allPlatforms.length; i < len; i++)
        {
            let oPlatform = data.route.allPlatforms[i];
            let listItem = m_oVar.listItemsMap.get(oPlatform.platformUniqueId);

            if(isDefined(listItem))
            {
                let time = listItem.append('div')
                    .attr('class', 'RouteDiagram-list__item__time');

                if(oPlatform.platformUniqueId === data.nextPlatform.platformUniqueId)
                {
                    time.classed('RouteDiagram-time__item--next-vehicle', true);
                }

                if(oPlatform.platformUniqueId === data.prevPlatform.platformUniqueId)
                {
                    time.classed('RouteDiagram-time__item--previous-vehicle', true);
                }

                time.append('span')
                    .attr('class', 'RouteDiagram-list__item__time-num')
                    .text(Math.floor(data.times[i] / 60));

                time.append('span')
                    .attr('class', 'RouteDiagram-list__item__time-text')
                    .text(' min');
            }
        }
    }
    
    function showTimesToLeftPanel (keys, data)
    {
        m_oVar.timeItems.classed('RouteDiagram-time__item--next-vehicle', false);
        m_oVar.timeItems.classed('RouteDiagram-time__item--previous-vehicle', false);

        for(let i = keys[0], len = data.route.allPlatforms.length; i < len; i++)
        {
            let oPlatform = data.route.allPlatforms[i];
            let timeItem = m_oVar.timeItemsMap.get(oPlatform.platformUniqueId);

            if(isDefined(timeItem))
            {
                let time = timeItem.append('div')
                    .attr('class', 'RouteDiagram-times__item__time');

                    if(oPlatform.platformUniqueId === data.nextPlatform.platformUniqueId)
                    {
                        timeItem.classed('RouteDiagram-time__item--next-vehicle', true);
                    }
    
                    if(oPlatform.platformUniqueId === data.prevPlatform.platformUniqueId)
                    {
                        timeItem.classed('RouteDiagram-time__item--previous-vehicle', true);
                    }

                time.append('span')
                    .attr('class', 'RouteDiagram-times__item__time-num')
                    .text(Math.floor(data.times[i] / 60));

                time.append('span')
                    .attr('class', 'RouteDiagram-times__item__time-text')
                    .text(' min');
            }
        }
    }
    
    function removeTimes ()
    {
        if(m_oConfig.vehicleTimesToLeftPanel)
        {
            d3.selectAll('.RouteDiagram-times__item__time').remove();
        }
        else
        {
            d3.selectAll('.RouteDiagram-list__item__time').remove();
        }
    }
    
    function setSvgSize ()
    {
        let oBox = m_oVar.svg.content.node().getBBox();
        let oWrapper = m_oVar.wrapperContent.node().getBoundingClientRect();
        
        m_oVar.svg.content.attr('height', oWrapper.height + 'px');
        m_oVar.svg.content.attr('width', oBox.width + m_oConfig.rectWidth + m_oConfig.rectMargin + 'px');
        
    }
    
    function compareVisibleRoutes (visibleRoutes)
    {
        return isDefined(m_oConfig.visibleRoutes) && visibleRoutes.size === m_oConfig.visibleRoutes.size && [...visibleRoutes].every(val => m_oConfig.visibleRoutes.has(val));
    }
    
    function compareSegmentOrderOfVehiclesAndPlatforms (oConfig, oVehicle, aRouteData, oRouteSvg)
    {
        let aRouteSegments = aRouteData.segments;
        
        for(let j = 0, lenJ = aRouteSegments.length; j < lenJ; j++)
        {
            for(let i = 0, len = aRouteSegments[j].platforms.length; i < len; i++)
            {
                let oPlatform = aRouteSegments[j].platforms[i];
                let oNextPlatform = aRouteSegments[j].platforms[i + 1];
                let oNextSegmentFirstPlatform = isDefined(aRouteSegments[j + 1]) ? aRouteSegments[j + 1].platforms[0] : null;
                let oNextSegmentSecondPlatform = isDefined(aRouteSegments[j + 1]) ? aRouteSegments[j + 1].platforms[1] : null;

                if(!isDefined(oPlatform) || !isDefined(oNextPlatform))
                {
                    continue;
                }
                
                if(oVehicle.segmentOrder === oPlatform.segmentOrder)
                {
                    let dY = 0;
                    let vehicleData = {};

                    if(oNextPlatform.platformId === 0 && oVehicle.segmentRatio <= 0.5)
                    {
                        dY =  oNextPlatform.y - ((oNextPlatform.y - oPlatform.y) * (1 - oVehicle.segmentRatio)) + m_oVar.offsetY;  
                        oNextPlatform = oNextSegmentSecondPlatform;
                    }
                    else if(oNextPlatform.platformId === 0 && oVehicle.segmentRatio > 0.5 && oNextSegmentFirstPlatform && oNextSegmentSecondPlatform)
                    {
                        dY = oNextSegmentSecondPlatform.y - ((oNextSegmentSecondPlatform.y - oNextSegmentFirstPlatform.y) * (1 - oVehicle.segmentRatio)) + m_oVar.offsetY;
                        oNextPlatform = oNextSegmentSecondPlatform;
                    }
                    else
                    {
                        dY = oNextPlatform.y - ((oNextPlatform.y - oPlatform.y) * (1 - oVehicle.segmentRatio)) + m_oVar.offsetY;
                    }

                    vehicleData = {
                        x: oPlatform.x,
                        y: dY,
                        parentSvg: oRouteSvg,
                        obuNumber: oVehicle.obuNumber,
                        segmentRatio: oVehicle.segmentRatio,
                        prevPlatform: oPlatform,
                        nextPlatform: oNextPlatform,
                        vehicleId: oVehicle.vehicleId,
                        vehicleType: oVehicle.vehicleType,
                        route: aRouteData,
                        times: isDefined(oVehicle.routeAttributes) ? oVehicle.routeAttributes.timesToNextStopsInSec : null
                    };
                    
                    oConfig.aVehicles.push(vehicleData);
                    
                    if(m_oVar.data.showVehicle === vehicleData.vehicleId)
                    {
                        showTimes(vehicleData);
                    }
                    
                    if(m_oConfig.showVehicle === vehicleData.vehicleId && !isDefined(m_oVar.data.showVehicle))
                    {
                        m_oVar.data.showVehicle = m_oConfig.showVehicle;
                        showTimes(vehicleData);
                    }

                    break; 
                }
            }
        }
    }
    
    function prepareVehiclesData ()
    {
        let oConfig = {
            aVehicles: []
        };
        
        if(isDefined(m_oConfig.vehiclesData))
        {   
            
            for(let i = 0, len = m_oConfig.vehiclesData.length; i < len; i++)
            {
                let oRouteSvg = d3.select('#RouteDiagram-route-' + m_oConfig.vehiclesData[i].routeId);   
                let aData = oRouteSvg.data()[0];
                
                if(isDefined(aData))
                {
                    let aVehicles = m_oConfig.vehiclesData[i].vehicles;

                    for(let j = 0, lenJ = aVehicles.length; j < lenJ; j++)
                    {
                        compareSegmentOrderOfVehiclesAndPlatforms(oConfig, aVehicles[j], aData, oRouteSvg);
                    }
                }

            }
            
            m_oVar.data.vehiclesPrepared = oConfig.aVehicles;
            
            return true;
        }
        
        return false;
    }
    
    function createVehiclesInRoutes ()
    {
        if(isDefined(m_oVar.data.vehiclesPrepared))
        {
            let dBusIconWidth = m_oVar.defs.busIcon.node().getBoundingClientRect().width * m_oConfig.vehicleIconScale || 23.66 + 2; //tie ciselka, korekcia kvoli firefox, skusit este nejak upravit
            let dBusIconHeight = m_oVar.defs.busIcon.node().getBoundingClientRect().height * m_oConfig.vehicleIconScale || 23.66 + 2; //tie ciselka, korekcia kvoli firefox, skusit este nejak upravit
            let dCorrectBusIcon = dBusIconWidth / 2;
            
            m_oVar.listItems.classed('RouteDiagram-list__item--next-vehicle', false);
            m_oVar.listItems.classed('RouteDiagram-list__item--previous-vehicle', false);

            m_oVar.svg.vehicles = m_oVar.svg.gVehicles.selectAll('use.RouteDiagram__vehicle').data(m_oVar.data.vehiclesPrepared);
            
            //add
            m_oVar.svg.vehicles
                .enter()
                .each(function(d, i) {

                    let oSelect = d3.select(this)
                        .append('use')
                        .attr('class', 'RouteDiagram__vehicle')
                        .attr('id', 'RouteDiagram-vehicle-' + d.vehicleId)
                        .on('click', vehicleClick);
                
                        if(isDefined(d.vehicleType) && isDefined(m_oConfig.vehicleIconsPath[VEHICLETYPES[d.vehicleType]]))
                        {
                            oSelect.attr('xlink:href', '#RouteDiagram-defs-vehicle-' + VEHICLETYPES[d.vehicleType]);
                        }
                        else
                        {
                            oSelect.attr('xlink:href', '#RouteDiagram-defs-vehicle-default');
                        }
                        
                        if(!isFirefox)
                        {
                            oSelect.attr('transform', 'translate(' + (d.x - (dCorrectBusIcon)) + ',' + (d.y - (dBusIconHeight / 2)) + ') scale(' + m_oConfig.vehicleIconScale + ')');
                        }
                        else
                        {
                            /*oSelect.attr('transform', 'scale(' + m_oConfig.vehicleIconScale + ')');
                            oSelect.attr('x', d.x - dCorrectBusIcon);
                            oSelect.attr('y', d.y);*/

                            oSelect.attr('transform', 'translate(' + (d.x - (dCorrectBusIcon + 2.5)) + ',' + (d.y - (dBusIconHeight / 2)) + ') scale(' + m_oConfig.vehicleIconScale + ')');
                        }
                        
                        if(d.vehicleId === m_oVar.data.showVehicle)
                        {
                            oSelect.classed('RouteDiagram__vehicle--selected', true);
                            m_oVar.listItemsMap.get(d.nextPlatform.platformUniqueId).classed('RouteDiagram-list__item--next-vehicle', true);
                            m_oVar.listItemsMap.get(d.prevPlatform.platformUniqueId).classed('RouteDiagram-list__item--previous-vehicle', true);
                        }
                    
                });
            
            //update
            m_oVar.svg.vehicles
                .each(function(d, i) {
                    let oSelect = d3.select(this);
                    let oTransition = oSelect
                        .transition()
                        .duration(m_oConfig.vehicleAnimateDuration);

                        if(!isFirefox)
                        {
                            oSelect.attr('transform', 'translate(' + (d.x - (dCorrectBusIcon)) + ',' + (d.y - (dBusIconHeight / 2)) + ') scale(' + m_oConfig.vehicleIconScale + ')');
                        }
                        else
                        {
                            /*oSelect.attr('transform', 'scale(' + m_oConfig.vehicleIconScale + ')');
                            oSelect.attr('x', d.x - dCorrectBusIcon);
                            oSelect.attr('y', d.y);*/

                            oSelect.attr('transform', 'translate(' + (d.x - (dCorrectBusIcon + 2.5)) + ',' + (d.y - (dBusIconHeight / 2)) + ') scale(' + m_oConfig.vehicleIconScale + ')');
                        }
                        
                        if(d.vehicleId === m_oVar.data.showVehicle)
                        {
                            oSelect.classed('RouteDiagram__vehicle--selected', true);
                            m_oVar.listItemsMap.get(d.nextPlatform.platformUniqueId).classed('RouteDiagram-list__item--next-vehicle', true);
                            m_oVar.listItemsMap.get(d.prevPlatform.platformUniqueId).classed('RouteDiagram-list__item--previous-vehicle', true);
                        }      
            });
            
            //remove
            m_oVar.svg.vehicles.exit().remove();
            
        }
    }
    
    function renderVehicle ()
    {
        removeTimes();
        
        let state = prepareVehiclesData();
        
        if(state)
        {
            createVehiclesInRoutes();
        }
        
    }
    
    function render (makePrepare = true)
    {
        //m_oVar.svg.g.html('');
        
        //let state = setDataByDirection();
        
        let state = createContent();
        
        if(state)
        {
            createSvgContent();
        }
        
        if(state && makePrepare)
        {
            state = setDataByDirection(); 
        }
        
        if(state)
        {
            state = createList();
            calculateRatioAndOfssetY();
            prepareData();
        }
        
        if(state)
        {
            state = createRoutesInDiagram();
        }
        
        if(state)
        {
            state = createCenterAxis();
        }
        
        if(state)
        {
            state = createSegmentsInRoutes();
        }
        
        if(state)
        {
            state = createPaths();
        }
        
        if(state)
        {
            state = createStopsInSegments();
        }
        if(state)
        {
            createCoverOfRoutes();
        }
        
        //m_oVar.svg.content.attr('height', m_oVar.listItemsHeight + 'px');
        
        setSvgSize();

    }
    
    /*
     * zmeni smer nacitanych tras a podla makeRender vykresli len tieto trasy
     */
    function changeDirection (direction, visibleRoutes = null, makeRender = true, cb)
    {
        if(isDefined(direction))
        {
            m_oConfig.direction = direction;
            m_oConfig.visibleRoutes = visibleRoutes;
            
            if(makeRender)
            {
                render();
            }
            
            if(isDefined(cb))
            {
                cb();
            }
        }
    }
    
    /*
     *  nastavi kompletne vsetky data a podla makeRender vykresli
     */
    function setData (routesData = null, vehiclesData = null, visibleRoutes = null, makeRender = true, cb)
    {
        if(isDefined(routesData))
        {
            m_oConfig.data = routesData;
            
            if(isDefined(visibleRoutes))
            {
                m_oConfig.visibleRoutes = visibleRoutes;
            }
            
            if(makeRender)
            {
                render();
            }
        }
        
        if(isDefined(vehiclesData))
        {
            if(makeRender)
            {
                renderVehicle();
            }
        }
        
        if(isDefined(cb))
        {
            cb();
        }
    }
    
     /*
     *  nastavi vozidla a podla makeRender vykresli
     */
    function setRoutesData (data, makeRender = true, cb)
    {
        if(isDefined(data))
        {
            m_oConfig.data = data;
            
            if(makeRender)
            {
                render();
                
                if(isDefined(cb))
                {
                    cb();
                }
            }
        }
    }
    
    /*
     * nastavi trasy a vozidla ktore maju byt viditelne, a na zaklade makeRender to vykresli
     */
    function updateVisibleData (visibleRoutes = null, vehiclesData = null, makeRender = true)
    {
        if(isDefined(visibleRoutes))
        {
            let bCompare = compareVisibleRoutes(visibleRoutes);
            m_oConfig.visibleRoutes = visibleRoutes;
            
            if(makeRender && !bCompare)
            {
                render();
            }
        }
        
        if(isDefined(vehiclesData))
        {
            m_oConfig.vehiclesData = vehiclesData;
            
            if(makeRender)
            {
                renderVehicle();
            }
        }
        
        
    }
    
    /*
     * nastavi vozidla a podla makeRender vykresli
     */
    function setVehiclesData (data, makeRender = true)
    {
        if(isDefined(data))
        {
            m_oConfig.vehiclesData = data;
            
            if(makeRender)
            {
                renderVehicle();
            }
        }
    }
    
    /*
     * nastavi niektoru z moznosti v potions na zaklade kluca option a hodnoty value, podla makeRender vykresli
     */
    function setOptions (option, value, makeRender = false)
    {
        if(m_oConfig[option] !== undefined)
        {
            m_oConfig[option] = value;
            
            if(makeRender)
            {
                render(false);
                renderVehicle();
            }
        }
    }
    
    function getRouteColors ()
    {
        if(isDefined(m_oVar.data.routesPrepared))
        {
            if(isDefined(m_oConfig.visibleRoutes))
            {
                return m_oVar.data.routesPrepared.map(route => {
                    return m_oConfig.visibleRoutes.has(route.routeId) ? {
                        routeId: route.routeId,
                        color: route.color
                    } : false;
                });
            }
            else
            {
                return m_oVar.data.routesPrepared.map(route => {
                    return {
                        routeId: route.routeId,
                        color: route.color
                    };
                });
            }
        }
    }
    
    function showVehicleTimes (vehicleId, cb)
    {
        let oVehicle = m_oVar.data.vehiclesPrepared.find(vehicle => vehicle.vehicleId === vehicleId) || null;
        
        if(isDefined(oVehicle))
        {
            removeTimes();
            showTimes(oVehicle);  
        }
        
        if(isDefined(cb))
        {
            cb(oVehicle);
        }
        
        return oVehicle;
    }
    
    function hideVehicleTimes ()
    {
        m_oVar.data.showVehicle === null;
        removeTimes();
    }
    
    function getVehicleData (vehicleId)
    {
        let oVehicle = m_oVar.data.vehiclesPrepared.find(vehicle => vehicle.vehicleId === vehicleId);
        
        return isDefined(oVehicle) ? oVehicle : null;
    }
    
    function renderDiagram ()
    {
        render();
        renderVehicle();
    }
    
    function on(path, cb)
    {
        let s = path.split('.');

        if(EVENTS.hasOwnProperty(s[0]) && EVENTS[s[0]].hasOwnProperty(s[1]))
        {
            EVENTS[s[0]][s[1]] = cb;
        }
    }
    
    function init()
    {
        m_oConfig = {
            content: isDefined(options.content) ? d3.select(options.content) : null, //content kde sa to vyrenderuje
            stopRadius: isDefined(options.stopRadius) ? options.stopRadius : DEFAULT.stopRadius, //priemer kruzku zastavky v diagrame
            rectRadiusX: isDefined(options.rectRadiusX) ? options.rectRadiusX : DEFAULT.rectRadiusX, //x zaoblenie contentu trasy
            rectRadiusY: isDefined(options.rectRadiusY) ? options.rectRadiusY : DEFAULT.rectRadiusY, //y zaoblenie content trasy
            rectMargin: isDefined(options.rectMargin) ? options.rectMargin : DEFAULT.rectMargin, //odsadenie medzi trasami v diagrame
            rectWidth: isDefined(options.rectWidth) ? options.rectWidth : DEFAULT.rectWidth, //sirka contentu s trasou
            listItemHeight: isDefined(options.listItemHeight) ? options.listItemHeight : DEFAULT.listItemHeight, //vyska contentu s nazvom zastavky - zoznam
            listItemWidth: isDefined(options.listItemWidth) ? options.listItemWidth : DEFAULT.listItemWidth, //sirka contentu s nazvom zastavky - zoznam
            listItemMinWidth: isDefined(options.listItemMinWidth) ? options.listItemMinWidth : DEFAULT.listItemMinWidth,
            allowMaxWidthOfList: isDefined(options.allowMaxWidthOfList) ? options.allowMaxWidthOfList : DEFAULT.allowMaxWidthOfList,
            direction: isDefined(options.direction) ? options.direction: DEFAULT.direction, //1 - forward. 0 - backward
            svgDirection: isDefined(options.svgDirection) ? options.svgDirection : DEFAULT.svgDirection,
            data: isDefined(options.data) ? options.data : [],
            vehiclesData: isDefined(options.vehiclesData) ? options.vehiclesData : null,
            visibleRoutes: isDefined(options.visibleRoutes) ? options.visibleRoutes : null,
            colorScheme: isDefined(options.colorScheme) ? options.colorScheme : DEFAULT.colorScheme,
            centerAxisColor: isDefined(options.centerAxisColor) ? options.centerAxisColor : DEFAULT.centerAxisColor,
            vehicleIconScale: isDefined(options.vehicleIconScale) ? options.vehicleIconScale : DEFAULT.vehicleIconScale,
            vehicleAnimateDuration: isDefined(options.vehicleAnimateDuration) ? options.animateDuration : DEFAULT.vehicleAnimateDuration,
            vehicleIconsPath: isDefined(options.vehicleIcons) ? options.vehicleIcons : DEFAULT.vehicleIconsPath,
            showStopIcon: isDefined(options.showStopIcon) ? options.showStopIcon : DEFAULT.showStopIcon,
            platformToSup: isDefined(options.platformToSup) ? options.platformToSup : DEFAULT.platformToSup,
            vehicleTimesToLeftPanel: isDefined(options.vehicleTimesToLeftPanel) ? options.vehicleTimesToLeftPanel : DEFAULT.vehicleTimesToLeftPanel,
            highlightPlatform: isDefined(options.highlightPlatform) ? options.highlightPlatform : null,
            showVehicle: isDefined(options.showVehicle) ? options.showVehicle : DEFAULT.showVehicle /* Ak je pri inicializacii hned zvolene vozidlo tak sa vykonaju procedury ako pri kliknuti na vozidlo */
            /*onmouseover: isDefined(options.onmouseover) ? options.onmouseover : null,
            onmouseout: isDefined(options.onmouseover) ? options.onmouseout : null,
            onclick: isDefined(options.onclick) ? options.onclick: null*/
        };

        if (isDefined(options.stopFill))
        {//farba vyplne kruzku zastavky v diagrame, default sa nastavuje dynamicky podla colorScheme
            m_oConfig.stopFill = options.stopFill;
        }
        else
        {
            m_oConfig.stopFill = DEFAULT.stopFill;
        }

        
        if(makeRender)
        {
            render();
            
            if(isDefined(m_oConfig.vehiclesData))
            {
                renderVehicle();
            }
        }
        
        
    }
    
    init();
    
    return {
        render: renderDiagram,
        changeDirection: changeDirection,
        setData: setData,
        setRoutesData: setRoutesData,
        setVehiclesData: setVehiclesData,
        updateVisibleData: updateVisibleData,
        getRouteColors: getRouteColors,
        setOptions: setOptions,
        showVehicleTimes: showVehicleTimes,
        hideVehicleTimes: hideVehicleTimes,
        getVehicleData: getVehicleData,
        on: on,
        m_oVar: m_oVar,
        m_oConfig: m_oConfig
    };
    
}
